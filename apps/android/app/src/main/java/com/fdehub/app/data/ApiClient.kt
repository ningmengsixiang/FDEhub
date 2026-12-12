package com.fdehub.app.data

import com.fdehub.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class CourseItem(
    val id: String,
    val title: String,
    val summary: String?,
    val instructorName: String?,
    val level: String?,
    val durationMinutes: Int?
)

data class CommunityPostItem(
    val id: String,
    val title: String,
    val summary: String?,
    val topic: String?,
    val authorName: String?
)

data class CourseSectionItem(
    val id: String,
    val title: String,
    val description: String?,
    val sortOrder: Int
)

data class CourseLessonItem(
    val id: String,
    val sectionId: String?,
    val title: String,
    val summary: String?,
    val lessonType: String,
    val durationSeconds: Double,
    val isPreview: Boolean,
    val articleText: String?,
    val externalUrl: String?,
    val videoUrl: String?
)

data class CourseDetailItem(
    val course: CourseItem,
    val enrolled: Boolean,
    val sections: List<CourseSectionItem>,
    val lessons: List<CourseLessonItem>
)

class ApiException(val status: Int, message: String) : Exception(message)

class ApiClient {
    private val baseUrl: String = BuildConfig.API_BASE_URL.trimEnd('/')

    suspend fun login(email: String, password: String): Pair<String, String> {
        val payload = post(
            "/api/v1/auth/login",
            JSONObject().put("email", email).put("password", password),
            null
        )
        val user = payload.optJSONObject("user") ?: JSONObject()
        return payload.getString("accessToken") to user.optString("displayName", "FDEhub 会员")
    }

    suspend fun refresh(token: String): Pair<String, String> {
        val payload = post("/api/v1/auth/refresh", JSONObject(), token)
        val user = payload.optJSONObject("user") ?: JSONObject()
        return payload.getString("accessToken") to user.optString("displayName", "FDEhub 会员")
    }

    suspend fun logout(token: String) {
        post("/api/v1/auth/logout", JSONObject(), token)
    }

    suspend fun courses(token: String?): List<CourseItem> = withContext(Dispatchers.IO) {
        val items = get("/api/v1/courses", token).optJSONArray("items") ?: return@withContext emptyList()
        (0 until items.length()).map { index ->
            val item = items.getJSONObject(index)
            CourseItem(
                id = item.optString("id"),
                title = item.optString("title"),
                summary = item.optString("summary").takeIf(String::isNotBlank),
                instructorName = item.optString("instructorName").takeIf(String::isNotBlank),
                level = item.optString("level").takeIf(String::isNotBlank),
                durationMinutes = item.optInt("durationMinutes").takeIf { it > 0 }
            )
        }
    }

    suspend fun courseDetail(courseId: String, token: String?): CourseDetailItem = withContext(Dispatchers.IO) {
        val payload = get("/api/v1/courses/$courseId", token)
        val courseJson = payload.optJSONObject("course") ?: JSONObject()
        val course = CourseItem(
            id = courseJson.optString("id"),
            title = courseJson.optString("title", "课程详情"),
            summary = courseJson.optString("summary").takeIf(String::isNotBlank),
            instructorName = courseJson.optString("instructorName").takeIf(String::isNotBlank),
            level = courseJson.optString("level").takeIf(String::isNotBlank),
            durationMinutes = courseJson.optInt("durationMinutes").takeIf { it > 0 }
        )
        val sections = payload.optJSONArray("sections").toObjectList().map { item ->
            CourseSectionItem(
                id = item.optString("id"),
                title = item.optString("title"),
                description = item.optString("description").takeIf(String::isNotBlank),
                sortOrder = item.optInt("sortOrder")
            )
        }
        val lessons = payload.optJSONArray("lessons").toObjectList().map { item ->
            val video = item.optJSONObject("videoAsset")
            CourseLessonItem(
                id = item.optString("id"),
                sectionId = item.optString("sectionId").takeIf(String::isNotBlank),
                title = item.optString("title"),
                summary = item.optString("summary").takeIf(String::isNotBlank),
                lessonType = item.optString("lessonType"),
                durationSeconds = item.optDouble("durationSeconds", 0.0),
                isPreview = item.optBoolean("isPreview", false),
                articleText = extractLexicalText(item.opt("articleBody")).takeIf(String::isNotBlank),
                externalUrl = item.optString("externalUrl").takeIf(String::isNotBlank),
                videoUrl = video?.optString("url")?.takeIf(String::isNotBlank)
            )
        }
        CourseDetailItem(
            course = course,
            enrolled = payload.optBoolean("enrolled", false),
            sections = sections,
            lessons = lessons
        )
    }

    suspend fun enroll(courseId: String, token: String): JSONObject =
        post("/api/v1/courses/$courseId/enroll", JSONObject(), token)

    suspend fun communityPosts(token: String?): List<CommunityPostItem> = withContext(Dispatchers.IO) {
        val items = get("/api/v1/community/posts?page=1&pageSize=12", token).optJSONArray("items")
            ?: return@withContext emptyList()
        (0 until items.length()).map { index ->
            val item = items.getJSONObject(index)
            val author = item.optJSONObject("author")
            CommunityPostItem(
                id = item.optString("id"),
                title = item.optString("title"),
                summary = item.optString("summary").takeIf(String::isNotBlank),
                topic = item.optString("topic").takeIf(String::isNotBlank),
                authorName = author?.optString("displayName")?.takeIf(String::isNotBlank)
            )
        }
    }

    private fun JSONArray?.toObjectList(): List<JSONObject> {
        if (this == null) return emptyList()
        return (0 until length()).mapNotNull { index -> optJSONObject(index) }
    }

    private fun extractLexicalText(value: Any?): String {
        return when (value) {
            is JSONObject -> buildString {
                val own = value.optString("text").takeIf { it.isNotBlank() && it != "null" }.orEmpty()
                append(own)
                val children = value.optJSONArray("children")
                if (children != null) {
                    for (index in 0 until children.length()) {
                        append(extractLexicalText(children.opt(index)))
                    }
                }
                val root = value.optJSONObject("root")
                if (root != null) append(extractLexicalText(root))
            }
            is JSONArray -> buildString {
                for (index in 0 until value.length()) append(extractLexicalText(value.opt(index)))
            }
            is String -> value
            else -> ""
        }
    }

    private suspend fun get(path: String, token: String?): JSONObject =
        request(path, "GET", null, token)

    private suspend fun post(path: String, body: JSONObject, token: String?): JSONObject =
        request(path, "POST", body, token)

    private suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        token: String?
    ): JSONObject = withContext(Dispatchers.IO) {
        val url = URL(baseUrl + path)
        val localDebug = BuildConfig.DEBUG &&
            (url.host == "10.0.2.2" || url.host == "localhost" || url.host == "127.0.0.1")
        require(url.protocol == "https" || localDebug) {
            "Release API requests must use HTTPS."
        }

        val connection = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10_000
            readTimeout = 20_000
            setRequestProperty("Accept", "application/json")
            token?.let { setRequestProperty("Authorization", "JWT " + it) }
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
            }
        }

        try {
            if (body != null) {
                connection.outputStream.use { output ->
                    output.write(body.toString().toByteArray(Charsets.UTF_8))
                }
            }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val root = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
            if (status !in 200..299) {
                val error = root.optJSONObject("error")
                throw ApiException(status, error?.optString("message") ?: "Request failed (HTTP " + status + ").")
            }
            root.optJSONObject("data") ?: throw ApiException(status, "Invalid API response envelope.")
        } finally {
            connection.disconnect()
        }
    }
}
