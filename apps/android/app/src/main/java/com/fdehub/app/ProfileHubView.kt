package com.fdehub.app

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.fdehub.app.data.ApiClient
import com.fdehub.app.data.FollowMemberItem
import com.fdehub.app.data.MemberContentItem
import com.fdehub.app.data.MemberProfileItem
import com.fdehub.app.data.MyCourseItem
import kotlinx.coroutines.launch

@Composable
fun ProfileHubContent(
    displayName: String,
    token: String?,
    myCourses: List<MyCourseItem>,
    api: ApiClient,
    loading: Boolean,
    onOpenCourses: () -> Unit,
    onSignIn: () -> Unit,
    onRefreshLearning: () -> Unit,
    onSignOut: () -> Unit,
    onProfileChanged: (String) -> Unit
) {
    val scope = rememberCoroutineScope()
    var section by remember { mutableStateOf("学习") }
    var profile by remember { mutableStateOf<MemberProfileItem?>(null) }
    var bookmarks by remember { mutableStateOf<List<MemberContentItem>>(emptyList()) }
    var recentViews by remember { mutableStateOf<List<MemberContentItem>>(emptyList()) }
    var follows by remember { mutableStateOf<List<FollowMemberItem>>(emptyList()) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var notice by remember { mutableStateOf<String?>(null) }
    var editor by remember { mutableStateOf(false) }
    var editName by remember { mutableStateOf("") }
    var editJob by remember { mutableStateOf("") }
    var editBio by remember { mutableStateOf("") }
    var focusAreas by remember { mutableStateOf(setOf<String>()) }

    fun loadSection(target: String) {
        section = target
        val activeToken = token ?: run { onSignIn(); return }
        scope.launch {
            busy = true
            error = null
            try {
                when (target) {
                    "资料" -> {
                        profile = api.memberProfile(activeToken)
                        profile?.let {
                            editName = it.displayName
                            editJob = it.jobTitle.orEmpty()
                            editBio = it.bio.orEmpty()
                            focusAreas = it.focusAreas.toSet()
                        }
                    }
                    "收藏" -> bookmarks = api.memberBookmarks(activeToken)
                    "浏览" -> recentViews = api.memberRecentViews(activeToken)
                    "关注" -> follows = api.memberFollows(activeToken)
                }
            } catch (e: Exception) {
                error = e.message ?: "个人中心数据加载失败。"
            } finally {
                busy = false
            }
        }
    }

    LaunchedEffect(token) {
        if (token != null) {
            runCatching { profile = api.memberProfile(token) }
                .onSuccess {
                    profile?.let {
                        editName = it.displayName
                        editJob = it.jobTitle.orEmpty()
                        editBio = it.bio.orEmpty()
                        focusAreas = it.focusAreas.toSet()
                    }
                }
                .onFailure { error = it.message ?: "个人资料加载失败。" }
        } else {
            profile = null
            bookmarks = emptyList()
            recentViews = emptyList()
            follows = emptyList()
        }
    }

    val completed = myCourses.sumOf { it.completedLessons }
    val total = myCourses.sumOf { it.totalLessons }
    val progress = if (total > 0) completed * 100 / total else 0

    Column(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(shape = RoundedCornerShape(18.dp)) {
                    Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                        Text("FDEHUB MEMBER CENTER", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall)
                        Text(if (token != null) (profile?.displayName ?: displayName) else "欢迎来到 FDEhub",
                            style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                        Text(profile?.jobTitle ?: if (token != null) "统一账号 · 多端学习同步" else "访客模式 · 浏览公开课程与社区",
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (token != null) {
                            Text(profile?.email.orEmpty(), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            TextButton(onClick = { loadSection("资料") }) { Text("编辑个人资料") }
                        } else {
                            Button(onClick = onSignIn) { Text("登录 / 注册") }
                        }
                    }
                }
            }
            if (token != null) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        MetricTile("课程", myCourses.size.toString(), Modifier.weight(1f))
                        MetricTile("完成课时", completed.toString(), Modifier.weight(1f))
                        MetricTile("整体进度", "$progress%", Modifier.weight(1f))
                    }
                }
                item {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        listOf("学习", "收藏", "浏览", "关注", "资料").forEach { tab ->
                            FilterChip(
                                selected = section == tab,
                                onClick = { if (section != tab) loadSection(tab) },
                                label = { Text(tab) },
                                enabled = !busy
                            )
                        }
                    }
                }
                when (section) {
                    "学习" -> {
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("我的课程", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                TextButton(onClick = onRefreshLearning, enabled = !loading) { Text(if (loading) "刷新中…" else "刷新") }
                            }
                        }
                        if (myCourses.isEmpty()) item { ProfileEmptyCard("还没有加入课程", "V1.0 所有课程免费，进入课程中心开始学习。") }
                        items(myCourses, key = { it.enrollmentId }) { item ->
                            Card(onClick = onOpenCourses) {
                                Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                    Text(item.course.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                    Text("${item.completedLessons} / ${item.totalLessons} 课时 · ${item.progressPercent}%",
                                        color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                                    LinearProgressIndicator(
                                        progress = { item.progressPercent.coerceIn(0, 100) / 100f },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }
                            }
                        }
                        item { OutlinedButton(onClick = onOpenCourses, modifier = Modifier.fillMaxWidth()) { Text("进入课程中心") } }
                    }
                    "收藏" -> {
                        item {
                            Text("我的收藏", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text("收藏仅展示当前仍然公开的内容。", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (bookmarks.isEmpty() && !busy) item { ProfileEmptyCard("还没有收藏", "在课程、案例、资源和社区内容中收藏有价值的资料。") }
                        items(bookmarks, key = { it.id }) { item ->
                            ContentRecordCard(item, trailing = {
                                TextButton(onClick = {
                                    scope.launch {
                                        busy = true
                                        try {
                                            api.removeMemberBookmark(item.targetType, item.targetId, token)
                                            bookmarks = bookmarks.filterNot { it.id == item.id }
                                            notice = "已取消收藏。"
                                        } catch (e: Exception) { error = e.message ?: "取消收藏失败。" }
                                        finally { busy = false }
                                    }
                                }, enabled = !busy) { Text("移除") }
                            })
                        }
                    }
                    "浏览" -> {
                        item {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("最近浏览", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                TextButton(onClick = {
                                    scope.launch {
                                        busy = true
                                        try {
                                            api.clearMemberRecentViews(token)
                                            recentViews = emptyList()
                                            notice = "浏览记录已清空。"
                                        } catch (e: Exception) { error = e.message ?: "清空浏览记录失败。" }
                                        finally { busy = false }
                                    }
                                }, enabled = recentViews.isNotEmpty() && !busy) { Text("清空") }
                            }
                        }
                        if (recentViews.isEmpty() && !busy) item { ProfileEmptyCard("暂无浏览记录", "你最近查看的公开课程、案例和社区内容会显示在这里。") }
                        items(recentViews, key = { it.id }) { ContentRecordCard(it) }
                    }
                    "关注" -> {
                        item { Text("我关注的成员", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold) }
                        if (follows.isEmpty() && !busy) item { ProfileEmptyCard("还没有关注成员", "在社区动态中关注优秀的 FDE 实践者。") }
                        items(follows, key = { it.id }) { member ->
                            Card {
                                Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                        Text(member.displayName, fontWeight = FontWeight.SemiBold)
                                        member.jobTitle?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                                        member.bio?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                                    }
                                    TextButton(onClick = {
                                        scope.launch {
                                            busy = true
                                            try {
                                                api.setMemberFollow(member.id, false, token)
                                                follows = follows.filterNot { it.id == member.id }
                                                notice = "已取消关注。"
                                            } catch (e: Exception) { error = e.message ?: "取消关注失败。" }
                                            finally { busy = false }
                                        }
                                    }, enabled = !busy) { Text("取消关注") }
                                }
                            }
                        }
                    }
                    "资料" -> {
                        item {
                            Text("个人资料", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text("完善职业方向与个人简介，帮助社区成员了解你的专业背景。", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                            Button(onClick = { editor = true }, enabled = profile != null && !busy) { Text("编辑资料") }
                        }
                    }
                }
                item {
                    OutlinedButton(onClick = onSignOut, modifier = Modifier.fillMaxWidth()) { Text("退出登录") }
                }
            }
            if (busy || loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
            error?.let { message -> item { Text(message, color = MaterialTheme.colorScheme.error) } }
            notice?.let { message -> item { Text(message, color = MaterialTheme.colorScheme.primary) } }
        }
    }

    if (editor) AlertDialog(
        onDismissRequest = { if (!busy) editor = false },
        title = { Text("编辑个人资料") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(editName, { editName = it }, label = { Text("显示名称（2–80字）") }, singleLine = true)
                OutlinedTextField(editJob, { editJob = it }, label = { Text("职业 / 职位（最多120字）") }, singleLine = true)
                OutlinedTextField(editBio, { editBio = it }, label = { Text("个人简介（最多600字）") }, minLines = 3)
                Text("关注方向（最多选择5项）", style = MaterialTheme.typography.labelMedium)
                val options = listOf("agent" to "智能体", "integration" to "系统集成", "rag" to "RAG", "production" to "生产交付", "career" to "职业发展")
                options.forEach { (value, label) ->
                    Row {
                        Checkbox(
                            checked = value in focusAreas,
                            onCheckedChange = { checked ->
                                focusAreas = if (checked && focusAreas.size < 5) focusAreas + value
                                else if (!checked) focusAreas - value else focusAreas
                            }
                        )
                        Text(label, modifier = Modifier.padding(top = 12.dp))
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = {
                val activeToken = token ?: return@Button
                if (editName.trim().length !in 2..80 || editJob.trim().length > 120 || editBio.trim().length > 600) {
                    error = "请检查资料长度要求。"; return@Button
                }
                scope.launch {
                    busy = true
                    try {
                        profile = api.updateMemberProfile(editName, editJob, editBio, focusAreas.toList(), activeToken)
                        onProfileChanged(profile?.displayName ?: editName.trim())
                        editor = false
                        notice = "个人资料已保存。"
                        error = null
                    } catch (e: Exception) { error = e.message ?: "个人资料保存失败。" }
                    finally { busy = false }
                }
            }, enabled = !busy && editName.trim().length >= 2) { Text(if (busy) "保存中…" else "保存") }
        },
        dismissButton = { TextButton(onClick = { editor = false }) { Text("取消") } }
    )
}

@Composable
private fun MetricTile(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier = modifier) {
        Column(Modifier.fillMaxWidth().padding(11.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun ContentRecordCard(item: MemberContentItem, trailing: (@Composable () -> Unit)? = null) {
    Card {
        Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(item.title, fontWeight = FontWeight.SemiBold)
                item.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall) }
                Text(item.targetType, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall)
            }
            trailing?.invoke()
        }
    }
}

@Composable
private fun ProfileEmptyCard(title: String, message: String) {
    Card {
        Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(message, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
