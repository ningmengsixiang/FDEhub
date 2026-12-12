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

data class MyCourseItem(
    val enrollmentId: String,
    val status: String,
    val enrolledAt: String?,
    val completedAt: String?,
    val lastViewedAt: String?,
    val course: CourseItem,
    val totalLessons: Int,
    val completedLessons: Int,
    val progressPercent: Int
)

data class LessonProgressItem(
    val positionSeconds: Double,
    val durationSeconds: Double,
    val progressPercent: Double,
    val completedAt: String?,
    val lastViewedAt: String?,
    val courseCompleted: Boolean?
)

class ApiException(val status: Int, message: String) : Exception(message)

data class MemberProfileItem(
    val id: String,
    val email: String,
    val displayName: String,
    val jobTitle: String?,
    val bio: String?,
    val focusAreas: List<String>
)

data class MemberContentItem(
    val id: String,
    val targetType: String,
    val targetId: String,
    val title: String,
    val summary: String?,
    val href: String?,
    val timestamp: String?
)

data class FollowMemberItem(
    val id: String,
    val displayName: String,
    val jobTitle: String?,
    val bio: String?,
    val followedAt: String?
)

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

    suspend fun register(email: String, password: String, displayName: String): String {
        val result = post("/api/v1/members/register",
            JSONObject().put("email", email).put("password", password)
                .put("displayName", displayName).put("acceptedTerms", true), null)
        return result.optString("message", "如果邮箱符合注册条件，系统会发送验证邮件。")
    }

    suspend fun requestPasswordReset(email: String): String {
        val result = post("/api/v1/auth/forgot-password", JSONObject().put("email", email), null)
        return result.optString("message", "如果邮箱符合条件，系统会发送密码重置邮件。")
    }

    suspend fun verifyEmail(token: String): Boolean {
        val result = post("/api/v1/auth/verify-email", JSONObject().put("token", token), null)
        return result.optBoolean("verified", false)
    }

    suspend fun resetPassword(token: String, password: String): String {
        val result = post("/api/v1/auth/reset-password",
            JSONObject().put("token", token).put("password", password), null)
        return result.optString("message", "密码已重置，请使用新密码重新登录。")
    }

    suspend fun refresh(token: String): Pair<String, String> {
        val payload = post("/api/v1/auth/refresh", JSONObject(), token)
        val user = payload.optJSONObject("user") ?: JSONObject()
        return payload.getString("accessToken") to user.optString("displayName", "FDEhub 会员")
    }

    suspend fun logout(token: String) {
        post("/api/v1/auth/logout", JSONObject(), token)
    }

    suspend fun memberProfile(token: String): MemberProfileItem {
        val item = get("/api/v1/members/me", token)
        return MemberProfileItem(
            id = item.optString("id"),
            email = item.optString("email"),
            displayName = item.optString("displayName", "FDEhub 会员"),
            jobTitle = item.optString("jobTitle").takeOptional(),
            bio = item.optString("bio").takeOptional(),
            focusAreas = item.optJSONArray("focusAreas").toStringList()
        )
    }

    suspend fun updateMemberProfile(
        displayName: String,
        jobTitle: String,
        bio: String,
        focusAreas: List<String>,
        token: String
    ): MemberProfileItem {
        val payload = JSONObject()
            .put("displayName", displayName.trim())
            .put("jobTitle", jobTitle.trim())
            .put("bio", bio.trim())
            .put("focusAreas", JSONArray(focusAreas))
        patch("/api/v1/members/me", payload, token)
        return memberProfile(token)
    }

    suspend fun memberBookmarks(token: String): List<MemberContentItem> =
        get("/api/v1/me/bookmarks", token).optJSONArray("items").toContentItems("savedAt")

    suspend fun memberBookmarkState(targetType: String, targetId: String, token: String): Boolean =
        get("/api/v1/me/bookmarks?targetType=$targetType&targetId=$targetId", token)
            .optBoolean("bookmarked", false)

    suspend fun setMemberBookmark(targetType: String, targetId: String, saved: Boolean, token: String): JSONObject =
        if (saved) post(
            "/api/v1/me/bookmarks",
            JSONObject().put("targetType", targetType).put("targetId", targetId),
            token
        ) else removeMemberBookmark(targetType, targetId, token)

    suspend fun removeMemberBookmark(targetType: String, targetId: String, token: String): JSONObject =
        request(
            "/api/v1/me/bookmarks",
            "DELETE",
            JSONObject().put("targetType", targetType).put("targetId", targetId),
            token
        )

    suspend fun recordMemberRecentView(targetType: String, targetId: String, token: String): JSONObject =
        post(
            "/api/v1/me/recent-views",
            JSONObject().put("targetType", targetType).put("targetId", targetId),
            token
        )

    suspend fun memberRecentViews(token: String): List<MemberContentItem> =
        get("/api/v1/me/recent-views", token).optJSONArray("items").toContentItems("viewedAt")

    suspend fun clearMemberRecentViews(token: String): JSONObject =
        delete("/api/v1/me/recent-views", token)

    suspend fun memberFollows(token: String): List<FollowMemberItem> =
        get("/api/v1/me/follows?type=following&limit=100", token)
            .optJSONArray("items").toObjectList().map { item ->
                FollowMemberItem(
                    id = item.optString("id"),
                    displayName = item.optString("displayName", "FDEhub 会员"),
                    jobTitle = item.optString("jobTitle").takeOptional(),
                    bio = item.optString("bio").takeOptional(),
                    followedAt = item.optString("followedAt").takeOptional()
                )
            }

    private fun JSONArray?.toStringList(): List<String> {
        if (this == null) return emptyList()
        return (0 until length()).mapNotNull { optString(it).takeIf(String::isNotBlank) }
    }

    private fun JSONArray?.toContentItems(timestampField: String): List<MemberContentItem> =
        toObjectList().map { item ->
            MemberContentItem(
                id = item.optString("id"),
                targetType = item.optString("targetType"),
                targetId = item.optString("targetId"),
                title = item.optString("title", "未命名内容"),
                summary = item.optString("summary").takeOptional(),
                href = item.optString("href").takeOptional(),
                timestamp = item.optString(timestampField).takeOptional()
            )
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

    suspend fun myCourses(token: String): List<MyCourseItem> = withContext(Dispatchers.IO) {
        val items = get("/api/v1/me/courses", token).optJSONArray("items")
            ?: return@withContext emptyList()
        (0 until items.length()).map { index ->
            val item = items.getJSONObject(index)
            val courseJson = item.optJSONObject("course") ?: JSONObject()
            val course = CourseItem(
                id = courseJson.optString("id"),
                title = courseJson.optString("title"),
                summary = courseJson.optString("summary").takeOptional(),
                instructorName = courseJson.optString("instructorName").takeOptional(),
                level = courseJson.optString("level").takeOptional(),
                durationMinutes = courseJson.optInt("durationMinutes").takeIf { it > 0 }
            )
            MyCourseItem(
                enrollmentId = item.optString("enrollmentId"),
                status = item.optString("status"),
                enrolledAt = item.optString("enrolledAt").takeOptional(),
                completedAt = item.optString("completedAt").takeOptional(),
                lastViewedAt = item.optString("lastViewedAt").takeOptional(),
                course = course,
                totalLessons = item.optInt("totalLessons"),
                completedLessons = item.optInt("completedLessons"),
                progressPercent = item.optInt("progressPercent")
            )
        }
    }

    suspend fun lessonProgress(courseId: String, lessonId: String, token: String): LessonProgressItem =
        parseProgress(get("/api/v1/courses/$courseId/lessons/$lessonId/progress", token))

    suspend fun saveVideoProgress(
        courseId: String,
        lessonId: String,
        positionSeconds: Double,
        token: String
    ): LessonProgressItem = parseProgress(
        put(
            "/api/v1/courses/$courseId/lessons/$lessonId/progress",
            JSONObject().put("positionSeconds", positionSeconds.coerceAtLeast(0.0)),
            token
        )
    )

    suspend fun completeLesson(courseId: String, lessonId: String, token: String): LessonProgressItem =
        parseProgress(post("/api/v1/courses/$courseId/lessons/$lessonId/complete", JSONObject(), token))

    private fun parseProgress(payload: JSONObject) = LessonProgressItem(
        positionSeconds = payload.optDouble("positionSeconds", 0.0),
        durationSeconds = payload.optDouble("durationSeconds", 0.0),
        progressPercent = payload.optDouble("progressPercent", 0.0),
        completedAt = payload.optString("completedAt").takeOptional(),
        lastViewedAt = payload.optString("lastViewedAt").takeOptional(),
        courseCompleted = if (payload.has("courseCompleted")) payload.optBoolean("courseCompleted") else null
    )

    private fun String.takeOptional(): String? =
        takeIf { it.isNotBlank() && it != "null" }

    suspend fun communityPosts(token: String?, feed: String = "recommended"): List<CommunityPostItem> = withContext(Dispatchers.IO) {
        val safeFeed = if (feed == "following") "following" else "recommended"
        val items = get("/api/v1/community/posts?feed=$safeFeed&page=1&pageSize=12", token).optJSONArray("items")
            ?: return@withContext emptyList()
        (0 until items.length()).map { index ->
            val item = items.getJSONObject(index)
            val author = item.optJSONObject("author")
            CommunityPostItem(
                id = item.optString("id"), title = item.optString("title"),
                summary = item.optString("summary").takeIf(String::isNotBlank),
                topic = item.optString("topic").takeIf(String::isNotBlank),
                authorName = author?.optString("displayName")?.takeIf(String::isNotBlank)
            )
        }
    }

    suspend fun communityPostDetail(postId: String, token: String?): JSONObject =
        get("/api/v1/community/posts/$postId", token)

    suspend fun communityLikeState(postId: String, token: String?): JSONObject =
        get("/api/v1/community/posts/$postId/like", token)

    suspend fun setCommunityLike(postId: String, liked: Boolean, token: String): JSONObject =
        if (liked) post("/api/v1/community/posts/$postId/like", JSONObject(), token)
        else delete("/api/v1/community/posts/$postId/like", token)

    suspend fun communityComments(postId: String, token: String?): JSONObject =
        get("/api/v1/community/posts/$postId/comments?limit=50", token)

    suspend fun addCommunityComment(postId: String, body: String, token: String): JSONObject =
        post("/api/v1/community/posts/$postId/comments", JSONObject().put("body", body), token)

    suspend fun withdrawCommunityComment(commentId: String, token: String): JSONObject =
        delete("/api/v1/community/comments/$commentId", token)

    suspend fun reportCommunityContent(targetType: String, targetId: String, reason: String, description: String?, token: String): JSONObject {
        val body = JSONObject().put("targetType", targetType).put("targetId", targetId).put("reason", reason)
        if (!description.isNullOrBlank()) body.put("description", description)
        return post("/api/v1/community/reports", body, token)
    }

    suspend fun setMemberFollow(memberId: String, following: Boolean, token: String): JSONObject =
        if (following) post("/api/v1/community/members/$memberId/follow", JSONObject(), token)
        else delete("/api/v1/community/members/$memberId/follow", token)

    suspend fun createCommunityPost(
        postType: String,
        title: String,
        topic: String,
        summary: String,
        body: JSONObject,
        token: String
    ): JSONObject = post(
        "/api/v1/community/posts",
        JSONObject()
            .put("postType", postType)
            .put("title", title)
            .put("topic", topic)
            .put("summary", summary)
            .put("body", body),
        token
    )

    suspend fun myCommunityPosts(token: String): List<JSONObject> =
        get("/api/v1/me/community-posts", token).optJSONArray("items").toObjectList()

    suspend fun createCommunityDraft(
        postType: String, title: String, topic: String, summary: String, body: JSONObject, token: String
    ): JSONObject = post(
        "/api/v1/me/community-posts",
        JSONObject().put("postType", postType).put("title", title).put("topic", topic)
            .put("summary", summary).put("body", body),
        token
    )

    suspend fun editableCommunityPost(postId: String, token: String): JSONObject =
        get("/api/v1/me/community-posts/$postId", token)

    suspend fun resubmitCommunityPost(
        postId: String, postType: String, title: String, topic: String, summary: String, body: JSONObject, token: String
    ): JSONObject = patch(
        "/api/v1/me/community-posts/$postId",
        JSONObject().put("postType", postType).put("title", title).put("topic", topic)
            .put("summary", summary).put("body", body),
        token
    )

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

    private suspend fun put(path: String, body: JSONObject, token: String?): JSONObject =
        request(path, "PUT", body, token)

    private suspend fun patch(path: String, body: JSONObject, token: String?): JSONObject =
        request(path, "PATCH", body, token)


    private suspend fun delete(path: String, token: String?): JSONObject =
        request(path, "DELETE", null, token)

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
