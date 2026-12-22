package expo.modules.k2fshortcuts

import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class Shortcut : Record {
  @Field lateinit var id: String
  @Field lateinit var title: String
  @Field lateinit var icon: String
}

private const val ACTION = "expo.modules.k2fshortcuts.OPEN"

class K2FShortcutsModule : Module() {
  private var pending: String? = null

  override fun definition() = ModuleDefinition {
    Name("K2FShortcuts")
    Events("onShortcut")

    OnNewIntent { intent ->
      if (intent.action == ACTION) {
        pending = intent.getStringExtra("id")
        sendEvent("onShortcut")
      }
    }

    AsyncFunction("takePending") {
      val intent = appContext.currentActivity?.intent
      val initial = if (intent?.action == ACTION && intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY == 0) {
        intent.getStringExtra("id").also { intent.removeExtra("id") }
      } else null
      (pending ?: initial).also { pending = null }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setItems") { items: List<Shortcut> ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1) return@AsyncFunction
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val manager = activity.getSystemService(ShortcutManager::class.java) ?: return@AsyncFunction
      val shortcuts = items.take(manager.maxShortcutCountPerActivity).mapIndexed { rank, item ->
        val intent = Intent(activity, activity.javaClass).setAction(ACTION).putExtra("id", item.id)
        val icon = activity.resources.getIdentifier("k2f_" + item.icon, "drawable", activity.packageName)
        ShortcutInfo.Builder(activity, item.id)
          .setShortLabel(item.title)
          .setIntent(intent)
          .setRank(rank)
          .apply { if (icon != 0) setIcon(Icon.createWithResource(activity, icon)) }
          .build()
      }
      if (shortcuts.isEmpty()) manager.removeAllDynamicShortcuts()
      else check(manager.setDynamicShortcuts(shortcuts)) { "Launcher shortcut updates are rate limited" }
    }
  }
}
