package cc.youplex.movies

import android.content.Context
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.honeygain.hgsdk.HgSdk

class HoneygainModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "HoneygainModule"

    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            ensureInitialized(reactApplicationContext.applicationContext)
            val result = Arguments.createMap().apply {
                putBoolean("isOptedIn", HgSdk.isOptedIn)
                putBoolean("isRunning", HgSdk.isRunning)
                putString("id", HgSdk.id)
            }
            promise.resolve(result)
        } catch (e: Exception) {
            Log.e(TAG, "getStatus failed: ${e.message}", e)
            promise.reject("HONEYGAIN_STATUS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun optIn(promise: Promise) {
        try {
            ensureInitialized(reactApplicationContext.applicationContext)
            HgSdk.optIn()
            HgSdk.start()
            val result = Arguments.createMap().apply {
                putBoolean("isOptedIn", HgSdk.isOptedIn)
                putBoolean("isRunning", HgSdk.isRunning)
                putString("id", HgSdk.id)
            }
            Log.d(TAG, "User opted in; running=${HgSdk.isRunning}")
            promise.resolve(result)
        } catch (e: Exception) {
            Log.e(TAG, "optIn failed: ${e.message}", e)
            promise.reject("HONEYGAIN_OPTIN_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun optOut(promise: Promise) {
        try {
            ensureInitialized(reactApplicationContext.applicationContext)
            HgSdk.optOut()
            HgSdk.stop()
            val result = Arguments.createMap().apply {
                putBoolean("isOptedIn", HgSdk.isOptedIn)
                putBoolean("isRunning", HgSdk.isRunning)
            }
            Log.d(TAG, "User opted out; running=${HgSdk.isRunning}")
            promise.resolve(result)
        } catch (e: Exception) {
            Log.e(TAG, "optOut failed: ${e.message}", e)
            promise.reject("HONEYGAIN_OPTOUT_ERROR", e.message, e)
        }
    }

    companion object {
        private const val TAG = "HoneygainSDK"
        private const val API_KEY = "f193b3ac3cda066d6e1ea91c33c1601d"

        @Volatile
        private var initialized = false

        fun ensureInitialized(context: Context) {
            if (initialized) return
            synchronized(this) {
                if (initialized) return
                HgSdk.initialize(context.applicationContext, API_KEY)
                HgSdk.enableLogging = BuildConfig.DEBUG
                HgSdk.onError = { err ->
                    Log.w(TAG, "SDK error: ${err.message}")
                }
                initialized = true
                Log.d(TAG, "Initialized (optedIn=${HgSdk.isOptedIn})")
            }
        }
    }
}
