package com.fdehub.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.fdehub.app.data.ApiClient
import com.fdehub.app.data.ApiException
import com.fdehub.app.data.CommunityPostItem
import com.fdehub.app.data.CourseItem
import com.fdehub.app.data.SecureTokenStore
import com.fdehub.app.ui.FdehubTheme
import kotlinx.coroutines.launch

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
    var courses by remember { mutableStateOf<List<CourseItem>>(emptyList()) }
    var posts by remember { mutableStateOf<List<CommunityPostItem>>(emptyList()) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun loadContent() {
        scope.launch {
            loading = true
            try {
                courses = api.courses(token)
                posts = api.communityPosts(token)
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
                        error = null
                    } catch (_: Exception) {
                        tokenStore.clear()
                        token = null
                        courses = emptyList()
                        posts = emptyList()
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

    LaunchedEffect(Unit) {
        if (token != null) loadContent()
    }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        if (token == null) {
            Column(
                modifier = Modifier.fillMaxSize().padding(24.dp),
                verticalArrangement = Arrangement.Center
            ) {
                Text("FDEhub", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Text("连接业务、技术与交付。", style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(28.dp))
                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("邮箱") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(12.dp))
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("密码") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
                Spacer(Modifier.height(18.dp))
                Button(
                    onClick = {
                        scope.launch {
                            loading = true
                            error = null
                            try {
                                val result = api.login(email.trim(), password)
                                tokenStore.write(result.first)
                                token = result.first
                                displayName = result.second
                                password = ""
                                loadContent()
                            } catch (exception: Exception) {
                                error = exception.message ?: "登录失败。"
                            } finally {
                                loading = false
                            }
                        }
                    },
                    enabled = !loading && email.isNotBlank() && password.isNotBlank(),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (loading) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                    else Text("登录 FDEhub")
                }
            }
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
                error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 20.dp)) }
                when (selectedTab) {
                    0 -> HomeContent(courses = courses, posts = posts, loading = loading)
                    1 -> CommunityContent(posts = posts)
                    2 -> CourseContent(courses = courses)
                    else -> ProfileContent(
                        displayName = displayName,
                        onSignOut = {
                            scope.launch {
                                token?.let { activeToken -> runCatching { api.logout(activeToken) } }
                                tokenStore.clear()
                                token = null
                                courses = emptyList()
                                posts = emptyList()
                            }
                        }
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
    }
}

@Composable
private fun HomeContent(courses: List<CourseItem>, posts: List<CommunityPostItem>, loading: Boolean) {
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
        items(courses.take(3)) { CourseCard(it) }
        item { Text("社区动态", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold) }
        items(posts.take(3)) { PostCard(it) }
        if (loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
    }
}

@Composable
private fun CommunityContent(posts: List<CommunityPostItem>) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (posts.isEmpty()) item { EmptyCard("社区动态", "目前还没有公开发布的社区内容。") }
        items(posts) { PostCard(it) }
    }
}

@Composable
private fun CourseContent(courses: List<CourseItem>) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (courses.isEmpty()) item { EmptyCard("课程正在准备中", "发布的免费课程会显示在这里。") }
        items(courses) { CourseCard(it) }
    }
}

@Composable
private fun ProfileContent(displayName: String, onSignOut: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text(displayName, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("学习记录、社区投稿与个人资料将在后续迭代接入。", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(20.dp))
        OutlinedButton(onClick = onSignOut) { Text("退出登录") }
    }
}

@Composable
private fun CourseCard(course: CourseItem) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(course.level ?: "FDE 学习", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
            Text(course.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            course.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            Text("免费", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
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
