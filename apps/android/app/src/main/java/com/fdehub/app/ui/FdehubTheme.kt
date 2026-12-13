package com.fdehub.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val FdehubColors = darkColorScheme(
    primary = Color(0xFFD9AD56),
    onPrimary = Color(0xFF17130B),
    secondary = Color(0xFFB99555),
    background = Color(0xFF090A0C),
    surface = Color(0xFF131417),
    onBackground = Color(0xFFF5F1E8),
    onSurface = Color(0xFFF5F1E8),
    error = Color(0xFFE66A63)
)

@Composable
fun FdehubTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = FdehubColors,
        content = content
    )
}
