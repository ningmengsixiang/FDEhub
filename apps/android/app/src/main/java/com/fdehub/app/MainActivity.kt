package com.fdehub.app

import android.os.Bundle
import android.net.Uri
import android.widget.MediaController
import android.widget.VideoView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.fdehub.app.data.ApiClient
import com.fdehub.app.data.ApiException
import com.fdehub.app.data.CommunityPostItem
import com.fdehub.app.data.CourseDetailItem
import com.fdehub.app.data.CourseItem
import com.fdehub.app.data.CourseLessonItem
import com.fdehub.app.data.LessonProgressItem
import com.fdehub.app.data.MyCourseItem
import com.fdehub.app.data.SecureTokenStore
import com.fdehub.app.ui.FdehubTheme
import kotlinx.coroutines.launch
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val tokenStore = SecureTokenStore(applicationContext)
        setContent {
            FdehubTheme {
                FdehubRoot(tokenStore = tokenStore)
            }
        }
    }
}

@Composable
private fun FdehubRoot(tokenStore: SecureTokenStore) {
    val api = remember { ApiClient() }
    val scope = rememberCoroutineScope()
    var token by remember { mutableStateOf(tokenStore.read()) }
    var displayName by remember { mutableStateOf("FDEhub 会员") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var displayNameInput by remember { mutableStateOf("") }
    var passwordConfirm by remember { mutableStateOf("") }
    var accountToken by remember { mutableStateOf("") }
    var acceptedTerms by remember { mutableStateOf(false) }
    var authMode by remember { mutableStateOf("登录") }
    var info by remember { mutableStateOf<String?>(null) }
    var courses by remember { mutableStateOf<List<CourseItem>>(emptyList()) }
    var posts by remember { mutableStateOf<List<CommunityPostItem>>(emptyList()) }
    var myCourses by remember { mutableStateOf<List<MyCourseItem>>(emptyList()) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var showLogin by remember { mutableStateOf(false) }
    var selectedCourse by remember { mutableStateOf<CourseItem?>(null) }
    var selectedDetail by remember { mutableStateOf<CourseDetailItem?>(null) }
    var detailLoading by remember { mutableStateOf(false) }
    var enrolling by remember { mutableStateOf(false) }
    var selectedLesson by remember { mutableStateOf<CourseLessonItem?>(null) }
    var selectedLessonCourseId by remember { mutableStateOf<String?>(null) }
    var selectedLessonEnrolled by remember { mutableStateOf(false) }

    fun loadContent() {
        scope.launch {
            loading = true
            try {
                courses = api.courses(token)
                posts = api.communityPosts(token)
                myCourses = token?.let { api.myCourses(it) }.orEmpty()
                error = null
            } catch (exception: Exception) {
                val currentToken = token
                if ((exception as? ApiException)?.status == 401 && currentToken != null) {
                    try {
                        val refreshed = api.refresh(currentToken)
                        tokenStore.write(refreshed.first)
                        token = refreshed.first
                        displayName = refreshed.second
                        courses = api.courses(refreshed.first)
                        posts = api.communityPosts(refreshed.first)
                        myCourses = api.myCourses(refreshed.first)
                        error = null
                    } catch (_: Exception) {
                        tokenStore.clear()
                        token = null
                        courses = emptyList()
                        posts = emptyList()
                        myCourses = emptyList()
                        displayName = "FDEhub 会员"
                        error = "登录状态已过期，请重新登录。"
                    }
                } else {
                    error = exception.message ?: "暂时无法加载内容。"
                }
            } finally {
                loading = false
            }
        }
    }

    fun openCourse(course: CourseItem) {
        selectedCourse = course
        selectedDetail = null
        detailLoading = true
        error = null
        token?.let { activeToken ->
            scope.launch { runCatching { api.recordMemberRecentView("courses", course.id, activeToken) } }
        }
        scope.launch {
            try {
                selectedDetail = api.courseDetail(course.id, token)
            } catch (exception: Exception) {
                error = exception.message ?: "暂时无法加载课程详情。"
            } finally {
                detailLoading = false
            }
        }
    }

    fun joinSelectedCourse() {
        val course = selectedCourse ?: return
        val activeToken = token
        if (activeToken == null) {
            showLogin = true
            return
        }
        scope.launch {
            enrolling = true
            error = null
            try {
                api.enroll(course.id, activeToken)
                selectedDetail = api.courseDetail(course.id, activeToken)
                myCourses = api.myCourses(activeToken)
            } catch (exception: Exception) {
                error = exception.message ?: "加入课程失败，请稍后重试。"
            } finally {
                enrolling = false
            }
        }
    }

    fun submitLogin() {
        scope.launch {
            loading = true
            error = null
            try {
                val result = api.login(email.trim(), password)
                tokenStore.write(result.first)
                token = result.first
                displayName = result.second
                password = ""
                showLogin = false
                courses = api.courses(result.first)
                posts = api.communityPosts(result.first)
                myCourses = api.myCourses(result.first)
                selectedCourse?.let { selectedDetail = api.courseDetail(it.id, result.first) }
            } catch (exception: Exception) {
                error = exception.message ?: "登录失败，请检查邮箱和密码。"
            } finally {
                loading = false
            }
        }
    }

    fun submitAccountAction() {
        scope.launch {
            loading = true
            error = null
            info = null
            try {
                when (authMode) {
                    "注册" -> {
                        require(email.contains("@")) { "请输入有效的邮箱地址。" }
                        require(displayNameInput.trim().length in 2..80) { "显示名称需要 2–80 个字符。" }
                        require(password.length in 12..128) { "密码长度需要 12–128 个字符。" }
                        require(password == passwordConfirm) { "两次输入的密码不一致。" }
                        require(acceptedTerms) { "请先同意服务条款与隐私政策。" }
                        info = api.register(email.trim(), password, displayNameInput.trim())
                        password = ""
                        passwordConfirm = ""
                        authMode = "登录"
                    }
                    "找回密码" -> {
                        require(email.contains("@")) { "请输入有效的邮箱地址。" }
                        info = api.requestPasswordReset(email.trim())
                        authMode = "登录"
                    }
                    "验证邮箱" -> {
                        require(accountToken.length >= 32) { "请粘贴完整的邮箱验证令牌。" }
                        api.verifyEmail(accountToken.trim())
                        info = "邮箱验证成功，可以使用邮箱和密码登录。"
                        authMode = "登录"
                    }
                    "重置密码" -> {
                        require(accountToken.length >= 20) { "请粘贴完整的密码重置令牌。" }
                        require(password.length in 12..128) { "密码长度需要 12–128 个字符。" }
                        require(password == passwordConfirm) { "两次输入的密码不一致。" }
                        info = api.resetPassword(accountToken.trim(), password)
                        password = ""
                        passwordConfirm = ""
                        authMode = "登录"
                    }
                }
            } catch (exception: Exception) {
                error = exception.message ?: "操作失败，请稍后重试。"
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(Unit) {
        loadContent()
    }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Box(modifier = Modifier.fillMaxSize()) {
            if (selectedCourse != null) {
                CourseDetailContent(
                    course = selectedCourse!!,
                    detail = selectedDetail,
                    courseProgress = myCourses.firstOrNull { it.course.id == selectedCourse!!.id },
                    loading = detailLoading,
                    enrolling = enrolling,
                    isSignedIn = token != null,
                    error = error,
                    api = api,
                    token = token,
                    onSignIn = { showLogin = true },
                    onBack = {
                        selectedCourse = null
                        selectedDetail = null
                        error = null
                    },
                    onEnroll = { joinSelectedCourse() },
                    onLessonClick = { lesson ->
                        selectedLesson = lesson
                        selectedLessonCourseId = selectedCourse!!.id
                        selectedLessonEnrolled = selectedDetail?.enrolled == true
                    }
                )
            } else {
                Column(modifier = Modifier.fillMaxSize()) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text("FDEhub", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                            Text(listOf("首页", "社区", "课程", "我的")[selectedTab], style = MaterialTheme.typography.titleLarge)
                        }
                        TextButton(onClick = { loadContent() }) { Text("刷新") }
                    }
                    error?.let {
                        Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 20.dp))
                    }
                    when (selectedTab) {
                        0 -> HomeContent(courses = courses, posts = posts, loading = loading, onCourseClick = ::openCourse)
                        1 -> CommunityHubContent(posts = posts, api = api, token = token, onSignIn = { showLogin = true }, onRefresh = { loadContent() })
                        2 -> CourseContent(courses = courses, myCourses = myCourses, isSignedIn = token != null, onSignIn = { showLogin = true }, onCourseClick = ::openCourse)
                        else -> ProfileHubContent(
                            displayName = displayName,
                            token = token,
                            myCourses = myCourses,
                            api = api,
                            loading = loading,
                            onOpenCourses = { selectedTab = 2 },
                            onSignIn = { showLogin = true },
                            onRefreshLearning = {
                                val activeToken = token
                                if (activeToken == null) showLogin = true else scope.launch {
                                    loading = true
                                    try {
                                        myCourses = api.myCourses(activeToken)
                                        error = null
                                    } catch (exception: Exception) {
                                        error = exception.message ?: "学习数据刷新失败。"
                                    } finally {
                                        loading = false
                                    }
                                }
                            },
                            onSignOut = {
                                scope.launch {
                                    token?.let { activeToken -> runCatching { api.logout(activeToken) } }
                                    tokenStore.clear()
                                    token = null
                                    myCourses = emptyList()
                                    courses = api.courses(null)
                                    posts = api.communityPosts(null)
                                    displayName = "FDEhub 会员"
                                }
                            },
                            onProfileChanged = { displayName = it }
                        )
                    }
                    NavigationBar {
                        val labels = listOf("首页", "社区", "课程", "我的")
                        val icons = listOf("⌂", "◎", "▶", "○")
                        labels.forEachIndexed { index, label ->
                            NavigationBarItem(
                                selected = selectedTab == index,
                                onClick = { selectedTab = index },
                                icon = { Text(icons[index]) },
                                label = { Text(label) }
                            )
                        }
                    }
                }
            }

            if (showLogin) {
                LoginDialog(
                    mode = authMode,
                    email = email,
                    password = password,
                    displayName = displayNameInput,
                    passwordConfirm = passwordConfirm,
                    accountToken = accountToken,
                    acceptedTerms = acceptedTerms,
                    loading = loading,
                    error = error,
                    info = info,
                    onModeChange = { authMode = it; error = null; info = null },
                    onEmailChange = { email = it },
                    onPasswordChange = { password = it },
                    onDisplayNameChange = { displayNameInput = it },
                    onPasswordConfirmChange = { passwordConfirm = it },
                    onTokenChange = { accountToken = it },
                    onTermsChange = { acceptedTerms = it },
                    onDismiss = { showLogin = false },
                    onSubmit = { if (authMode == "登录") submitLogin() else submitAccountAction() }
                )
            }

            selectedLesson?.let { lesson ->
                LessonContentDialog(
                    lesson = lesson,
                    courseId = selectedLessonCourseId.orEmpty(),
                    isEnrolled = selectedLessonEnrolled,
                    token = token,
                    api = api,
                    onDismiss = {
                        selectedLesson = null
                        selectedLessonCourseId = null
                        selectedLessonEnrolled = false
                    },
                    onLearningDataChanged = {
                        token?.let { activeToken -> scope.launch { runCatching { myCourses = api.myCourses(activeToken) } } }
                    }
                )
            }
        }
    }
}

@Composable
private fun HomeContent(
    courses: List<CourseItem>,
    posts: List<CommunityPostItem>,
    loading: Boolean,
    onCourseClick: (CourseItem) -> Unit
) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(20.dp)
            ) {
                Column(Modifier.padding(20.dp)) {
                    Text("FORWARD DEPLOYED ENGINEER", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall)
                    Spacer(Modifier.height(8.dp))
                    Text("连接业务、技术与交付。", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("知识、工具、案例和社区实践，一个地方持续进阶。", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item { Text("精选课程", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold) }
        items(courses.take(3), key = { it.id }) { course -> CourseCard(course, onClick = { onCourseClick(course) }) }
        item { Text("社区动态", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold) }
        items(posts, key = { it.id }) { PostCard(it) }
        if (loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
        if (courses.isEmpty() && !loading) item { EmptyCard("课程正在准备中", "发布的免费课程会显示在这里。") }
    }
}

@Composable
private fun CommunityContent(posts: List<CommunityPostItem>) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (posts.isEmpty()) item { EmptyCard("社区动态", "目前还没有公开发布的社区内容。") }
        items(posts, key = { it.id }) { PostCard(it) }
    }
}

@Composable
private fun CourseContent(
    courses: List<CourseItem>,
    myCourses: List<MyCourseItem>,
    isSignedIn: Boolean,
    onSignIn: () -> Unit,
    onCourseClick: (CourseItem) -> Unit
) {
    var showingMine by remember { mutableStateOf(false) }
    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            FilterChip(
                selected = !showingMine,
                onClick = { showingMine = false },
                label = { Text("发现课程") }
            )
            FilterChip(
                selected = showingMine,
                onClick = { showingMine = true },
                label = { Text("我的课程") }
            )
        }

        when {
            !showingMine -> LazyColumn(
                contentPadding = PaddingValues(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (courses.isEmpty()) item { EmptyCard("课程正在准备中", "发布的免费课程会显示在这里。") }
                items(courses, key = { it.id }) { course -> CourseCard(course, onClick = { onCourseClick(course) }) }
            }

            !isSignedIn -> Column(
                modifier = Modifier.fillMaxSize().padding(24.dp),
                verticalArrangement = Arrangement.Center
            ) {
                EmptyCard("登录查看我的课程", "加入的免费课程和学习进度会同步显示在这里。")
                Spacer(Modifier.height(16.dp))
                Button(onClick = onSignIn) { Text("登录 / 注册") }
            }

            myCourses.isEmpty() -> Column(
                modifier = Modifier.fillMaxSize().padding(24.dp),
                verticalArrangement = Arrangement.Center
            ) {
                EmptyCard("还没有加入课程", "选择一门免费课程，开始你的 FDE 学习。")
            }

            else -> LazyColumn(
                contentPadding = PaddingValues(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(myCourses, key = { it.enrollmentId }) { item ->
                    EnrolledCourseCard(item, onClick = { onCourseClick(item.course) })
                }
            }
        }
    }
}

@Composable
private fun EnrolledCourseCard(item: MyCourseItem, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    item.course.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.weight(1f)
                )
                Text(
                    if (item.status == "completed") "已完成" else "学习中",
                    color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.labelMedium
                )
            }
            Text(
                item.completedLessons.toString() + "/" + item.totalLessons + " 课时 · " + item.progressPercent + "%",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.labelSmall
            )
            LinearProgressIndicator(
                progress = { item.progressPercent.coerceIn(0, 100) / 100f },
                modifier = Modifier.fillMaxWidth()
            )
            Text("继续学习", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Composable
private fun CourseDetailContent(
    course: CourseItem,
    detail: CourseDetailItem?,
    courseProgress: MyCourseItem?,
    loading: Boolean,
    enrolling: Boolean,
    isSignedIn: Boolean,
    error: String?,
    api: ApiClient,
    token: String?,
    onSignIn: () -> Unit,
    onBack: () -> Unit,
    onEnroll: () -> Unit,
    onLessonClick: (CourseLessonItem) -> Unit
) {
    var bookmarked by remember(course.id) { mutableStateOf(false) }
    var bookmarkBusy by remember { mutableStateOf(false) }
    var bookmarkMessage by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(course.id, token) {
        bookmarked = if (token == null) false else runCatching {
            api.memberBookmarkState("courses", course.id, token)
        }.getOrDefault(false)
    }
    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            TextButton(onClick = onBack) { Text("‹ 返回") }
            Text("课程详情", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.width(52.dp))
        }
        LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(Modifier.fillMaxWidth().padding(18.dp)) {
                        Text(course.level ?: "FDE 学习", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
                        Text(course.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                        course.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                        Spacer(Modifier.height(10.dp))
                        Text(
                            buildString {
                                append("免费课程")
                                course.instructorName?.let { append(" · ").append(it) }
                                course.durationMinutes?.let { append(" · ").append(it).append(" 分钟") }
                            },
                            color = MaterialTheme.colorScheme.primary,
                            style = MaterialTheme.typography.labelMedium
                        )

                        OutlinedButton(
                            onClick = {
                                val activeToken = token ?: run { onSignIn(); return@OutlinedButton }
                                scope.launch {
                                    bookmarkBusy = true
                                    try {
                                        api.setMemberBookmark("courses", course.id, !bookmarked, activeToken)
                                        bookmarked = !bookmarked
                                        bookmarkMessage = if (bookmarked) "已加入收藏。" else "已取消收藏。"
                                    } catch (e: Exception) {
                                        bookmarkMessage = e.message ?: "收藏操作失败。"
                                    } finally {
                                        bookmarkBusy = false
                                    }
                                }
                            },
                            enabled = !bookmarkBusy,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (bookmarkBusy) "处理中…" else if (bookmarked) "已收藏课程 · 取消收藏" else "收藏课程")
                        }
                        bookmarkMessage?.let { Text(it, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall) }
                    }
                }
            }
            if (loading) {
                item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
            }
            if (detail != null) {
                if (courseProgress != null) {
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                Text("我的学习进度", fontWeight = FontWeight.SemiBold)
                                Text(courseProgress.progressPercent.toString() + "%", color = MaterialTheme.colorScheme.primary)
                            }
                            LinearProgressIndicator(
                                progress = { courseProgress.progressPercent.coerceIn(0, 100) / 100f },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Text(
                                courseProgress.completedLessons.toString() + "/" + courseProgress.totalLessons + " 课时已完成",
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                    }
                }
                if (detail.enrolled) {
                    item { Text("已加入课程 · 全部课时已解锁", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold) }
                } else {
                    item {
                        Button(
                            onClick = onEnroll,
                            enabled = !enrolling,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (enrolling) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                            else Text(if (isSignedIn) "加入免费课程" else "登录后加入免费课程")
                        }
                    }
                }
                detail.sections.forEach { section ->
                    item(key = "section-\${section.id}") {
                        Text(section.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                    items(detail.lessons.filter { it.sectionId == section.id }, key = { it.id }) { lesson ->
                        LessonRow(
                            lesson = lesson,
                            canOpen = detail.enrolled || lesson.isPreview,
                            onClick = { onLessonClick(lesson) }
                        )
                    }
                }
                val sectionIds = detail.sections.map { it.id }.toSet()
                val ungrouped = detail.lessons.filter { it.sectionId == null || it.sectionId !in sectionIds }
                if (ungrouped.isNotEmpty()) {
                    item { Text("课程内容", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
                    items(ungrouped, key = { it.id }) { lesson ->
                        LessonRow(
                            lesson = lesson,
                            canOpen = detail.enrolled || lesson.isPreview,
                            onClick = { onLessonClick(lesson) }
                        )
                    }
                }
                if (detail.lessons.isEmpty()) {
                    item { EmptyCard("课程内容正在准备中", "课程团队发布课时后会显示在这里。") }
                }
            } else if (!loading) {
                item { EmptyCard("暂时无法加载课程", error ?: "请检查网络后重试。") }
            }
            error?.let { message ->
                item { Text(message, color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}

@Composable
private fun LessonRow(lesson: CourseLessonItem, canOpen: Boolean, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        enabled = canOpen,
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface,
            disabledContainerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.55f)
        )
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(14.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(lesson.title, fontWeight = FontWeight.SemiBold)
                lesson.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall) }
            }
            Spacer(Modifier.width(12.dp))
            Text(
                when {
                    !canOpen -> "🔒"
                    lesson.isPreview -> "可预览"
                    else -> "打开"
                },
                color = MaterialTheme.colorScheme.primary,
                style = MaterialTheme.typography.labelSmall
            )
        }
    }
}

@Composable
private fun LessonContentDialog(
    lesson: CourseLessonItem,
    courseId: String,
    isEnrolled: Boolean,
    token: String?,
    api: ApiClient,
    onDismiss: () -> Unit,
    onLearningDataChanged: () -> Unit
) {
    val uriHandler = LocalUriHandler.current
    val scope = rememberCoroutineScope()
    var progress by remember(lesson.id) { mutableStateOf<LessonProgressItem?>(null) }
    var videoView by remember(lesson.id) { mutableStateOf<VideoView?>(null) }
    var initialProgressLoaded by remember(lesson.id) { mutableStateOf(false) }
    var resumeApplied by remember(lesson.id) { mutableStateOf(false) }
    var completing by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val videoUrl = lesson.videoUrl?.takeIf { it.startsWith("https://", ignoreCase = true) }
    val isComplete = progress?.completedAt != null || (progress?.progressPercent ?: 0.0) >= 90.0

    LaunchedEffect(lesson.id, token, isEnrolled) {
        if (isEnrolled && token != null) {
            runCatching { api.lessonProgress(courseId, lesson.id, token) }
                .onSuccess { progress = it }
                .onFailure { error = it.message ?: "学习记录读取失败。" }
        }
        initialProgressLoaded = true
    }

    LaunchedEffect(videoView, progress?.positionSeconds, initialProgressLoaded) {
        val view = videoView ?: return@LaunchedEffect
        if (!initialProgressLoaded || resumeApplied) return@LaunchedEffect
        val position = progress?.positionSeconds ?: 0.0
        if (position > 1.0) view.seekTo((position * 1000).toInt())
        resumeApplied = true
    }

    LaunchedEffect(videoView, token, isEnrolled, lesson.id) {
        if (!isEnrolled || token == null || lesson.lessonType != "video") return@LaunchedEffect
        while (isActive) {
            delay(15_000)
            val view = videoView ?: continue
            if (!view.isPlaying) continue
            val position = (view.currentPosition / 1000.0).coerceAtLeast(0.0)
            if (position <= 0.0) continue
            runCatching { api.saveVideoProgress(courseId, lesson.id, position, token) }
                .onSuccess {
                    progress = it
                    if (it.completedAt != null || it.courseCompleted == true) onLearningDataChanged()
                }
                .onFailure { error = it.message ?: "学习进度保存失败。" }
        }
    }

    fun closeLesson() {
        val view = videoView
        if (isEnrolled && token != null && lesson.lessonType == "video" && view != null && view.currentPosition > 0) {
            val position = (view.currentPosition / 1000.0).coerceAtLeast(0.0)
            view.pause()
            scope.launch {
                runCatching { api.saveVideoProgress(courseId, lesson.id, position, token) }
                    .onSuccess {
                        progress = it
                        if (it.completedAt != null || it.courseCompleted == true) onLearningDataChanged()
                    }
                onDismiss()
            }
        } else {
            view?.pause()
            onDismiss()
        }
    }

    DisposableEffect(videoView) {
        onDispose { videoView?.pause() }
    }

    Dialog(
        onDismissRequest = { closeLesson() },
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxWidth(0.96f).fillMaxHeight(0.9f),
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        lesson.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f)
                    )
                    TextButton(onClick = { closeLesson() }) { Text("关闭") }
                }
                Column(
                    modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    lesson.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }

                    when (lesson.lessonType) {
                        "article" -> Text(lesson.articleText?.takeIf(String::isNotBlank) ?: "本课时暂无可显示的正文。")
                        "external" -> {
                            Text("这是一个外部课程课时。打开外部学习内容后，可返回此处标记完成。")
                            val target = lesson.externalUrl?.takeIf { it.startsWith("https://", ignoreCase = true) }
                            if (target != null) {
                                OutlinedButton(onClick = { uriHandler.openUri(target) }) { Text("打开外部课程") }
                            }
                        }
                        "video" -> {
                            if (videoUrl != null) {
                                AndroidView(
                                    modifier = Modifier.fillMaxWidth().height(230.dp),
                                    factory = { viewContext ->
                                        VideoView(viewContext).apply {
                                            val mediaController = MediaController(viewContext)
                                            mediaController.setAnchorView(this)
                                            setMediaController(mediaController)
                                            setOnPreparedListener { player -> player.start() }
                                            setOnCompletionListener { player ->
                                                if (isEnrolled && token != null && lesson.durationSeconds > 0.0) {
                                                    scope.launch {
                                                        runCatching {
                                                            api.saveVideoProgress(courseId, lesson.id, lesson.durationSeconds, token)
                                                        }.onSuccess {
                                                            progress = it
                                                            onLearningDataChanged()
                                                        }.onFailure {
                                                            error = it.message ?: "视频完成状态保存失败。"
                                                        }
                                                    }
                                                }
                                            }
                                            setVideoURI(Uri.parse(videoUrl))
                                            videoView = this
                                        }
                                    },
                                    update = { view -> videoView = view }
                                )
                            } else {
                                EmptyCard("视频暂不可用", "当前课时没有可播放的 HTTPS 视频地址。")
                            }
                            progress?.let { saved ->
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text("学习进度", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelSmall)
                                        Text(saved.progressPercent.toInt().toString() + "%", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall)
                                    }
                                    LinearProgressIndicator(
                                        progress = { (saved.progressPercent / 100.0).toFloat().coerceIn(0f, 1f) },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }
                            }
                        }
                    }

                    if (!isEnrolled) {
                        Text(
                            "当前为公开预览。加入课程后可保存学习进度。",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.bodySmall
                        )
                    } else if (lesson.lessonType != "video") {
                        Button(
                            onClick = {
                                if (token != null) {
                                    scope.launch {
                                        completing = true
                                        runCatching { api.completeLesson(courseId, lesson.id, token) }
                                            .onSuccess {
                                                progress = it
                                                error = null
                                                onLearningDataChanged()
                                            }
                                            .onFailure { error = it.message ?: "课时完成状态保存失败。" }
                                        completing = false
                                    }
                                }
                            },
                            enabled = !completing && !isComplete,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (completing) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                            else Text(if (isComplete) "已完成本课时" else "标记为已完成")
                        }
                    } else {
                        Text(
                            "系统每 15 秒自动保存播放进度，退出课时也会保存当前位置。",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }

                    error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                }
                Spacer(Modifier.height(12.dp))
            }
        }
    }
}

@Composable
private fun LoginDialog(
    mode: String,
    email: String,
    password: String,
    displayName: String,
    passwordConfirm: String,
    accountToken: String,
    acceptedTerms: Boolean,
    loading: Boolean,
    error: String?,
    info: String?,
    onModeChange: (String) -> Unit,
    onEmailChange: (String) -> Unit,
    onPasswordChange: (String) -> Unit,
    onDisplayNameChange: (String) -> Unit,
    onPasswordConfirmChange: (String) -> Unit,
    onTokenChange: (String) -> Unit,
    onTermsChange: (Boolean) -> Unit,
    onDismiss: () -> Unit,
    onSubmit: () -> Unit
) {
    val modes = listOf("登录", "注册", "验证邮箱", "找回密码", "重置密码")
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (mode == "注册") "创建 FDEhub 账号" else "FDEhub 账号") },
        text = {
            Column(
                modifier = Modifier.heightIn(max = 520.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(9.dp)
            ) {
                Text("多端共用同一会员账号、课程和学习记录。", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    modes.forEach { item ->
                        TextButton(onClick = { onModeChange(item) }, contentPadding = PaddingValues(horizontal = 5.dp, vertical = 2.dp)) {
                            Text(item, color = if (mode == item) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
                if (mode in listOf("登录", "注册", "找回密码")) {
                    OutlinedTextField(
                        value = email, onValueChange = onEmailChange, label = { Text("邮箱") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true, modifier = Modifier.fillMaxWidth()
                    )
                }
                if (mode == "注册") {
                    OutlinedTextField(value = displayName, onValueChange = onDisplayNameChange,
                        label = { Text("显示名称（2–80 字）") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                if (mode == "验证邮箱" || mode == "重置密码") {
                    OutlinedTextField(value = accountToken, onValueChange = onTokenChange,
                        label = { Text(if (mode == "验证邮箱") "粘贴邮箱验证令牌" else "粘贴密码重置令牌") },
                        singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                if (mode == "登录" || mode == "注册" || mode == "重置密码") {
                    OutlinedTextField(
                        value = password, onValueChange = onPasswordChange,
                        label = { Text(if (mode == "登录") "密码" else "密码（至少 12 位）") },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true, modifier = Modifier.fillMaxWidth()
                    )
                }
                if (mode == "注册" || mode == "重置密码") {
                    OutlinedTextField(value = passwordConfirm, onValueChange = onPasswordConfirmChange,
                        label = { Text("再次输入密码") }, visualTransformation = PasswordVisualTransformation(),
                        singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                if (mode == "注册") {
                    Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                        Checkbox(checked = acceptedTerms, onCheckedChange = onTermsChange)
                        Text("我已阅读并同意服务条款与隐私政策", style = MaterialTheme.typography.bodySmall)
                    }
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                info?.let { Text(it, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall) }
            }
        },
        confirmButton = {
            TextButton(onClick = onSubmit, enabled = !loading && when (mode) {
                "登录" -> email.contains("@") && password.isNotEmpty()
                "注册" -> email.contains("@") && displayName.trim().length in 2..80 &&
                    password.length in 12..128 && password == passwordConfirm && acceptedTerms
                "找回密码" -> email.contains("@")
                "验证邮箱" -> accountToken.length >= 32
                else -> accountToken.length >= 20 && password.length in 12..128 && password == passwordConfirm
            }) {
                if (loading) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                else Text(when (mode) {
                    "登录" -> "登录"
                    "注册" -> "注册并发送验证邮件"
                    "验证邮箱" -> "验证邮箱"
                    "找回密码" -> "发送重置邮件"
                    else -> "重置密码"
                })
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("关闭") } }
    )
}

@Composable
private fun ProfileContent(
    displayName: String,
    isSignedIn: Boolean,
    myCourses: List<MyCourseItem>,
    loading: Boolean,
    onOpenCourses: () -> Unit,
    onSignIn: () -> Unit,
    onRefresh: () -> Unit,
    onSignOut: () -> Unit
) {
    val completedLessons = myCourses.sumOf { it.completedLessons }
    val totalLessons = myCourses.sumOf { it.totalLessons }
    val overallProgress = if (totalLessons > 0) (completedLessons * 100 / totalLessons) else 0

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(18.dp)
            ) {
                Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(if (isSignedIn) "个人中心" else "欢迎来到 FDEhub", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Text(if (isSignedIn) displayName else "访客模式", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text(
                        if (isSignedIn) "你的学习记录保存在 FDEhub 账户中，并可在各端同步。"
                        else "浏览公开课程和社区内容无需登录，登录后即可加入免费课程并同步学习进度。",
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (!isSignedIn) Button(onClick = onSignIn) { Text("登录 / 注册") }
                }
            }
        }
        if (isSignedIn) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ProfileMetricCard("课程", myCourses.size.toString(), Modifier.weight(1f))
                    ProfileMetricCard("已完成课时", completedLessons.toString(), Modifier.weight(1f))
                    ProfileMetricCard("总体进度", "$overallProgress%", Modifier.weight(1f))
                }
            }
            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("我的学习", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    TextButton(onClick = onRefresh, enabled = !loading) {
                        if (loading) CircularProgressIndicator(Modifier.size(15.dp), strokeWidth = 2.dp)
                        else Text("刷新")
                    }
                }
            }
            if (myCourses.isEmpty()) {
                item { EmptyCard("还没有加入课程", "所有 V1.0 课程免费。前往课程中心选择课程，开始你的 FDE 学习。") }
            } else {
                items(myCourses, key = { it.enrollmentId }) { enrollment ->
                    Card(
                        onClick = onOpenCourses,
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(enrollment.course.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                                Text(if (enrollment.status == "completed") "已完成" else "学习中", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall)
                            }
                            Text(
                                "${enrollment.completedLessons} / ${enrollment.totalLessons} 课时 · ${enrollment.progressPercent}%",
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                style = MaterialTheme.typography.bodySmall
                            )
                            LinearProgressIndicator(
                                progress = { (enrollment.progressPercent.coerceIn(0, 100) / 100f) },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Text("查看课程", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
            }
            item {
                OutlinedButton(onClick = onOpenCourses, modifier = Modifier.fillMaxWidth()) { Text("进入课程中心") }
                OutlinedButton(onClick = onSignOut, modifier = Modifier.fillMaxWidth()) { Text("退出登录") }
            }
        }
    }
}

@Composable
private fun ProfileMetricCard(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier = modifier, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun CourseCard(course: CourseItem, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(course.level ?: "FDE 学习", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
            Text(course.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            course.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                course.instructorName?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelSmall) }
                Text("免费 · 查看详情", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
private fun PostCard(post: CommunityPostItem) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(post.topic ?: "社区分享", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
            Text(post.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            post.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            post.authorName?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelSmall) }
        }
    }
}

@Composable
private fun EmptyCard(title: String, message: String) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.fillMaxWidth().padding(20.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(message, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
