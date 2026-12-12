plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

val configuredApiBaseUrl = providers.gradleProperty("fdehubApiBaseUrl").orNull

android {
    namespace = "com.fdehub.app"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.fdehub.app"
        minSdk = 26
        targetSdk = 37
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField(
            "String",
            "API_BASE_URL",
            "\"\${configuredApiBaseUrl ?: "http://10.0.2.2:3000"}\""
        )
        manifestPlaceholders["allowCleartext"] = "false"
    }

    buildTypes {
        debug {
            manifestPlaceholders["allowCleartext"] = "true"
        }
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.12.00")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.13.0")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.11.1")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.11.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
    debugImplementation("androidx.compose.ui:ui-tooling")
}

tasks.configureEach {
    if (name.contains("Release", ignoreCase = true) &&
        name.contains("assemble", ignoreCase = true) &&
        configuredApiBaseUrl.isNullOrBlank()
    ) {
        doFirst {
            throw GradleException("Set -PfdehubApiBaseUrl=https://your-production-api-origin before building a Release APK.")
        }
    }
}
