package com.fdehub.app

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.fdehub.app.data.ApiClient
import com.fdehub.app.data.CommunityPostItem
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

@Composable
fun CommunityHubContent(posts: List<CommunityPostItem>, api: ApiClient, token: String?, onSignIn: () -> Unit, onRefresh: () -> Unit) {
    val scope = rememberCoroutineScope()
    var feed by remember { mutableStateOf("recommended") }
    var rows by remember { mutableStateOf(posts) }
    var selected by remember { mutableStateOf<CommunityPostItem?>(null) }
    var detail by remember { mutableStateOf<JSONObject?>(null) }
    var liked by remember { mutableStateOf(false) }
    var likes by remember { mutableIntStateOf(0) }
    var comments by remember { mutableStateOf<List<JSONObject>>(emptyList()) }
    var draft by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var notice by remember { mutableStateOf<String?>(null) }
    var composer by remember { mutableStateOf(false) }
    var report by remember { mutableStateOf(false) }
    var reportTargetType by remember { mutableStateOf("post") }
    var reportTargetId by remember { mutableStateOf("") }
    var followingAuthor by remember { mutableStateOf(false) }
    var bookmarked by remember { mutableStateOf(false) }
    var reason by remember { mutableStateOf("spam") }
    var description by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("practice") }
    var title by remember { mutableStateOf("") }
    var topic by remember { mutableStateOf("") }
    var summary by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var draftBlocks by remember { mutableStateOf(listOf(DraftContentBlock(1, "paragraph", ""))) }
    var nextBlockId by remember { mutableIntStateOf(2) }
    var originalBodyText by remember { mutableStateOf("") }
    var originalBody by remember { mutableStateOf<JSONObject?>(null) }
    var bodyBlockType by remember { mutableStateOf("paragraph") }
    var mySubmissions by remember { mutableStateOf<List<JSONObject>>(emptyList()) }
    var editingSubmissionId by remember { mutableStateOf<String?>(null) }

    fun refreshFeed(next: String) {
        if (next == "following" && token == null) { onSignIn(); return }
        feed = next
        scope.launch {
            loading = true; error = null
            try { rows = api.communityPosts(token, next) }
            catch (e: Exception) { error = e.message ?: "社区动态加载失败。" }
            finally { loading = false }
        }
    }
    fun openPost(post: CommunityPostItem) {
        selected = post; detail = null; comments = emptyList(); notice = null; error = null
        if (token != null) scope.launch { runCatching { api.recordMemberRecentView("community-posts", post.id, token) } }
        scope.launch {
            loading = true
            try {
                detail = api.communityPostDetail(post.id, token)
                followingAuthor = detail?.optJSONObject("author")?.optBoolean("isFollowing", false) ?: false
                bookmarked = token?.let { activeToken -> runCatching { api.memberBookmarkState("community-posts", post.id, activeToken) }.getOrDefault(false) } ?: false
                if (detail?.optString("status") == "published") {
                    val state = api.communityLikeState(post.id, token)
                    liked = state.optBoolean("liked"); likes = state.optInt("likeCount")
                    val list = api.communityComments(post.id, token).optJSONArray("items") ?: JSONArray()
                    comments = (0 until list.length()).mapNotNull { list.optJSONObject(it) }
                }
            } catch (e: Exception) { error = e.message ?: "动态详情加载失败。" }
            finally { loading = false }
        }
    }
    fun toggleLike() {
        val post = selected ?: return
        val activeToken = token ?: run { onSignIn(); return }
        scope.launch {
            busy = true
            try {
                val result = api.setCommunityLike(post.id, !liked, activeToken)
                liked = result.optBoolean("liked", !liked); likes = result.optInt("likeCount", likes)
            } catch (e: Exception) { error = e.message ?: "点赞失败。" }
            finally { busy = false }
        }
    }
    fun sendComment() {
        val post = selected ?: return
        val activeToken = token ?: run { onSignIn(); return }
        if (draft.trim().length !in 2..2000) { error = "评论需要 2–2000 个字符。"; return }
        scope.launch {
            busy = true
            try {
                api.addCommunityComment(post.id, draft.trim(), activeToken); draft = ""
                notice = "评论已提交，审核通过后公开。"
                val list = api.communityComments(post.id, token).optJSONArray("items") ?: JSONArray()
                comments = (0 until list.length()).mapNotNull { list.optJSONObject(it) }
            } catch (e: Exception) { error = e.message ?: "评论提交失败。" }
            finally { busy = false }
        }
    }
    fun loadMySubmissions() {
        val activeToken = token ?: run { mySubmissions = emptyList(); return }
        scope.launch {
            runCatching { api.myCommunityPosts(activeToken) }
                .onSuccess { mySubmissions = it }
                .onFailure { error = it.message ?: "个人投稿加载失败。" }
        }
    }
    fun editSubmission(item: JSONObject) {
        val activeToken = token ?: run { onSignIn(); return }
        val id = item.optString("id")
        scope.launch {
            busy = true
            try {
                val editable = api.editableCommunityPost(id, activeToken)
                editingSubmissionId = id
                type = editable.optString("postType", "practice")
                title = editable.optString("title")
                topic = editable.optString("topic")
                summary = editable.optString("summary")
                body = editable.optString("bodyText")
                draftBlocks = listOf(DraftContentBlock(1, "paragraph", body))
                nextBlockId = 2
                originalBodyText = body
                originalBody = editable.optJSONObject("body")?.let { JSONObject(it.toString()) }
                bodyBlockType = "paragraph"
                composer = true
                error = null
            } catch (e: Exception) { error = e.message ?: "无法读取投稿草稿。" }
            finally { busy = false }
        }
    }
    fun saveDraft() {
        val activeToken = token ?: run { onSignIn(); return }
        val t = title.trim(); val tp = topic.trim(); val s = summary.trim(); val b = draftBlocks.joinToString("\\n") { it.text.trim() }
        if (t.length !in 8..120 || tp.length !in 2..80 || s.length !in 20..500 || b.length !in 20..12000 || draftBlocks.isEmpty()) {
            error = "请检查标题、话题、摘要和正文长度要求。"; return
        }
        val lexical = buildLexicalDocument(draftBlocks)
        scope.launch {
            busy = true
            try {
                api.createCommunityDraft(type, t, tp, s, lexical, activeToken)
                composer = false; editingSubmissionId = null
                notice = "草稿已保存，可在我的投稿中继续编辑并提交审核。"
                title = ""; topic = ""; summary = ""; body = ""; draftBlocks = listOf(DraftContentBlock(1, "paragraph", "")); nextBlockId = 2
                loadMySubmissions()
            } catch (e: Exception) { error = e.message ?: "草稿保存失败。" }
            finally { busy = false }
        }
    }
    fun sendPost() {
        val activeToken = token ?: run { onSignIn(); return }
        val t = title.trim(); val tp = topic.trim(); val s = summary.trim(); val b = draftBlocks.joinToString("\\n") { it.text.trim() }
        if (t.length !in 8..120 || tp.length !in 2..80 || s.length !in 20..500 || b.length !in 20..12000 || draftBlocks.isEmpty()) {
            error = "请检查标题、话题、摘要和正文长度要求。"; return
        }
        val lexical = if (editingSubmissionId != null && draftBlocks.joinToString("") { it.text } == originalBodyText && originalBody != null) {
            JSONObject(originalBody.toString())
        } else {
            buildLexicalDocument(draftBlocks)
        }
        scope.launch {
            busy = true
            try {
                val result = if (editingSubmissionId != null) {
                    api.resubmitCommunityPost(editingSubmissionId!!, type, t, tp, s, lexical, activeToken)
                } else {
                    api.createCommunityPost(type, t, tp, s, lexical, activeToken)
                }
                composer = false; editingSubmissionId = null; originalBody = null; originalBodyText = ""
                notice = "投稿已提交，状态：${result.optString("status", "in_review")}。审核通过后公开。"
                title = ""; topic = ""; summary = ""; body = ""
                rows = api.communityPosts(activeToken, feed); loadMySubmissions(); onRefresh()
            } catch (e: Exception) { error = e.message ?: "投稿提交失败。" }
            finally { busy = false }
        }
    }

    LaunchedEffect(posts) { if (feed == "recommended" && selected == null) rows = posts }
    LaunchedEffect(token) { loadMySubmissions() }
    if (selected != null) {
        val post = selected!!
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                TextButton(onClick = { selected = null; detail = null; error = null }) { Text("‹ 返回社区") }
                Text("动态详情", modifier = Modifier.padding(14.dp))
            }
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                item {
                    Text(detail?.optString("topic")?.takeIf { it.isNotBlank() } ?: post.topic ?: "社区分享", color = MaterialTheme.colorScheme.primary)
                    Text(detail?.optString("title")?.takeIf { it.isNotBlank() } ?: post.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text(detail?.optJSONObject("author")?.optString("displayName") ?: post.authorName ?: "FDEhub 会员", style = MaterialTheme.typography.labelSmall)
                    Text(detail?.opt("body")?.let { plainText(it) }?.takeIf { it.isNotBlank() } ?: detail?.optString("summary") ?: post.summary.orEmpty())
                }
                if (detail?.optString("status") == "published") {
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = ::toggleLike, enabled = !busy) { Text((if (liked) "♥ 已点赞" else "♡ 点赞") + " · " + likes) }
                            TextButton(onClick = {
                                val activeToken = token ?: run { onSignIn(); return@TextButton }
                                scope.launch {
                                    busy = true
                                    try {
                                        api.setMemberBookmark("community-posts", post.id, !bookmarked, activeToken)
                                        bookmarked = !bookmarked
                                        notice = if (bookmarked) "已加入收藏。" else "已取消收藏。"
                                    } catch (e: Exception) { error = e.message ?: "收藏操作失败。" }
                                    finally { busy = false }
                                }
                            }, enabled = !busy) { Text(if (bookmarked) "已收藏" else "收藏") }
                            TextButton(onClick = {
                                reportTargetType = "post"; reportTargetId = post.id; report = true
                            }, enabled = token != null) { Text("举报动态") }
                            val authorId = detail?.optJSONObject("author")?.optString("id").orEmpty()
                            if (authorId.isNotBlank() && authorId != "null") {
                                TextButton(onClick = {
                                    val activeToken = token ?: run { onSignIn(); return@TextButton }
                                    scope.launch {
                                        busy = true
                                        try {
                                            val result = api.setMemberFollow(authorId, !followingAuthor, activeToken)
                                            followingAuthor = result.optBoolean("following", !followingAuthor)
                                            notice = if (followingAuthor) "已关注作者。" else "已取消关注。"
                                        } catch (e: Exception) { error = e.message ?: "关注操作失败。" }
                                        finally { busy = false }
                                    }
                                }, enabled = !busy) { Text(if (followingAuthor) "已关注作者" else "关注作者") }
                            }
                        }
                    }
                    item { Text("评论（${comments.size}）", style = MaterialTheme.typography.titleMedium) }
                    if (token != null) item {
                        OutlinedTextField(draft, { draft = it }, modifier = Modifier.fillMaxWidth(), label = { Text("写下评论") }, minLines = 2)
                        Button(onClick = ::sendComment, enabled = !busy && draft.trim().length >= 2) { Text("提交评论") }
                    } else item { TextButton(onClick = onSignIn) { Text("登录后参与评论") } }
                    items(comments, key = { it.optString("id") }) { comment ->
                        Card { Column(Modifier.fillMaxWidth().padding(12.dp)) {
                            Text(comment.optJSONObject("member")?.optString("displayName") ?: "社区会员")
                            Text(comment.optString("body"))
                            if (comment.optString("status") == "pending") {
                                Text("审核中", color = MaterialTheme.colorScheme.primary)
                                TextButton(onClick = {
                                    val id = comment.optString("id")
                                    scope.launch { try {
                                        api.withdrawCommunityComment(id, token!!)
                                        comments = comments.filterNot { it.optString("id") == id }
                                        notice = "已撤回待审核评论。"
                                    } catch (e: Exception) { error = e.message ?: "撤回失败。" } }
                                }) { Text("撤回评论") }
                            } else if (token != null) {
                                TextButton(onClick = {
                                    reportTargetType = "comment"
                                    reportTargetId = comment.optString("id")
                                    report = true
                                }) { Text("举报评论") }
                            }
                        } }
                    }
                } else if (detail != null) item { Text("这条投稿尚未公开，仅作者本人可查看。") }
                if (loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
                notice?.let { item { Text(it, color = MaterialTheme.colorScheme.primary) } }
                error?.let { item { Text(it, color = MaterialTheme.colorScheme.error) } }
            }
        }
    } else {
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    FilterChip(feed == "recommended", { refreshFeed("recommended") }, label = { Text("推荐") })
                    FilterChip(feed == "following", { refreshFeed("following") }, label = { Text("关注") })
                }
                Button(onClick = { if (token == null) onSignIn() else composer = true }) { Text("发布") }
            }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 16.dp)) }
            notice?.let { Text(it, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(horizontal = 16.dp)) }
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
                if (token != null) {
                    item { Text("我的社区投稿", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
                    items(mySubmissions, key = { "submission-" + it.optString("id") }) { submission ->
                        Card {
                            Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(submission.optString("title"), fontWeight = FontWeight.SemiBold)
                                Text("状态：${submission.optString("status")}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                submission.optString("moderationNote").takeIf { it.isNotBlank() && it != "null" }?.let { Text("审核意见：$it", style = MaterialTheme.typography.bodySmall) }
                                if (submission.optString("status") in listOf("draft", "revision_requested")) {
                                    OutlinedButton(onClick = { editSubmission(submission) }, enabled = !busy) { Text("编辑并重新提交") }
                                }
                            }
                        }
                    }
                }
                if (rows.isEmpty() && !loading) item { Text("还没有公开动态。工程实践、技术讨论与案例复盘会在审核通过后展示。") }
                items(rows, key = { it.id }) { post ->
                    Card(onClick = { openPost(post) }) {
                        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(post.topic ?: "社区分享", color = MaterialTheme.colorScheme.primary)
                            Text(post.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            post.summary?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                            Text(post.authorName ?: "FDEhub 会员", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
        }
    }
    if (composer) AlertDialog(
        onDismissRequest = { if (!busy) { composer = false; editingSubmissionId = null } },
        title = { Text(if (editingSubmissionId == null) "发布社区动态" else "编辑社区投稿") },
        text = {
            Column(Modifier.heightIn(max = 500.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    listOf("practice" to "实践", "discussion" to "讨论", "case" to "案例", "resource" to "资源").forEach { (v, label) ->
                        FilterChip(type == v, { type = v }, label = { Text(label) })
                    }
                }
                OutlinedTextField(title, { title = it }, label = { Text("标题（8–120字）") })
                OutlinedTextField(topic, { topic = it }, label = { Text("话题（2–80字）") })
                OutlinedTextField(summary, { summary = it }, label = { Text("摘要（20–500字）" )}, minLines = 2)
                draftBlocks.forEachIndexed { index, block ->
                    Card {
                        Column(Modifier.fillMaxWidth().padding(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("内容块 ${index + 1}", modifier = Modifier.weight(1f), style = MaterialTheme.typography.labelMedium)
                                if (draftBlocks.size > 1) TextButton(onClick = { draftBlocks = draftBlocks.filterIndexed { i, _ -> i != index } }) { Text("删除") }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                listOf("paragraph" to "段落", "heading" to "标题", "quote" to "引用", "list" to "列表", "code" to "代码").forEach { (v, label) ->
                                    FilterChip(block.type == v, { draftBlocks = draftBlocks.mapIndexed { i, item -> if (i == index) item.copy(type = v) else item } }, label = { Text(label) })
                                }
                            }
                            OutlinedTextField(block.text, { value -> draftBlocks = draftBlocks.mapIndexed { i, item -> if (i == index) item.copy(text = value) else item } }, modifier = Modifier.fillMaxWidth(), label = { Text("正文内容") }, minLines = 3)
                        }
                    }
                }
                OutlinedButton(onClick = { draftBlocks = draftBlocks + DraftContentBlock(nextBlockId++, "paragraph", "") }, enabled = draftBlocks.size < 30) { Text("＋ 添加内容块") }
                Text("支持一篇投稿包含多个段落、标题、引用、列表和代码块。V1.0 暂不支持图片和嵌入内容。", style = MaterialTheme.typography.bodySmall)
                Text(if (editingSubmissionId == null) "可以先保存为仅自己可见的草稿，也可以直接提交审核。" else "修改内容提交后将重新进入平台审核。", style = MaterialTheme.typography.bodySmall)
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (editingSubmissionId == null) {
                    OutlinedButton(onClick = ::saveDraft, enabled = !busy) { Text("保存草稿") }
                }
                Button(onClick = ::sendPost, enabled = !busy) {
                    Text(if (busy) "处理中…" else if (editingSubmissionId == null) "提交审核" else "重新提交审核")
                }
            }
        },
        dismissButton = { TextButton(onClick = { composer = false; editingSubmissionId = null }) { Text("取消") } }
    )
    if (report && selected != null) AlertDialog(
        onDismissRequest = { report = false }, title = { Text(if (reportTargetType == "comment") "举报这条评论" else "举报这条动态") },
        text = {
            Column {
                listOf("spam" to "垃圾信息", "harassment" to "骚扰攻击", "privacy" to "侵犯隐私", "copyright" to "版权问题", "misinformation" to "不实信息", "other" to "其他").forEach { (v, label) ->
                    Row { RadioButton(reason == v, { reason = v }); Text(label, modifier = Modifier.padding(top = 12.dp)) }
                }
                OutlinedTextField(description, { description = it }, label = { Text("补充说明（选填）") })
            }
        },
        confirmButton = { Button(onClick = {
            val targetId = reportTargetId
            val targetType = reportTargetType
            scope.launch { busy = true
                try { api.reportCommunityContent(targetType, targetId, reason, description, token!!)
                    report = false; notice = "举报已提交，感谢你帮助维护社区环境。"
                } catch (e: Exception) { error = e.message ?: "举报提交失败。" }
                finally { busy = false }
            }
        }, enabled = !busy) { Text("提交举报") } },
        dismissButton = { TextButton(onClick = { report = false }) { Text("取消") } }
    )
}

private fun plainText(value: Any?): String = when (value) {
    is JSONObject -> buildString {
        value.optString("text").takeIf { it.isNotBlank() && it != "null" }?.let(::append)
        value.optJSONArray("children")?.let { for (i in 0 until it.length()) append(plainText(it.opt(i))) }
        value.optJSONObject("root")?.let { append(plainText(it)) }
    }
    is JSONArray -> buildString { for (i in 0 until value.length()) append(plainText(value.opt(i))) }
    is String -> value
    else -> ""
}

private data class DraftContentBlock(val id: Int, val type: String, val text: String)

private fun buildLexicalDocument(blocks: List<DraftContentBlock>): JSONObject {
    val children = JSONArray()
    blocks.forEach { block ->
        val textNode = JSONObject().put("type", "text").put("version", 1).put("text", block.text)
            .put("detail", 0).put("format", 0).put("mode", "normal").put("style", "")
        val paragraph = JSONObject().put("type", "paragraph").put("version", 1)
            .put("direction", "ltr").put("format", "").put("indent", 0)
            .put("children", JSONArray().put(textNode))
        val node = when (block.type) {
            "heading" -> JSONObject().put("type", "heading").put("version", 1).put("tag", "h2")
                .put("direction", "ltr").put("format", "").put("indent", 0).put("children", JSONArray().put(textNode))
            "quote" -> JSONObject().put("type", "quote").put("version", 1).put("children", JSONArray().put(paragraph))
            "list" -> JSONObject().put("type", "list").put("version", 1).put("listType", "bullet").put("start", 1)
                .put("children", JSONArray().put(JSONObject().put("type", "listitem").put("version", 1).put("value", 1).put("children", JSONArray().put(paragraph))))
            "code" -> JSONObject().put("type", "code").put("version", 1).put("language", "text")
                .put("children", JSONArray().put(JSONObject().put("type", "code-highlight").put("version", 1).put("text", block.text)))
            else -> paragraph
        }
        children.put(node)
    }
    val root = JSONObject().put("type", "root").put("version", 1).put("direction", "ltr")
        .put("format", "").put("indent", 0).put("children", children)
    return JSONObject().put("root", root)
}
