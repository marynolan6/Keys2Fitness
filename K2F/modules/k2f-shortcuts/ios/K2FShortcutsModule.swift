import ExpoModulesCore
import UIKit

private struct Shortcut: Record {
  @Field var id = ""
  @Field var title = ""
  @Field var icon = ""
}

// Expo forwards the scene's cold-start shortcut before JavaScript can subscribe.
public final class K2FShortcutSubscriber: ExpoAppDelegateSubscriber {
  static var pending: String?
  static weak var listener: K2FShortcutsModule?

  public func application(_ application: UIApplication,
                          didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    guard let shortcut = options?[.shortcutItem] as? UIApplicationShortcutItem else { return true }
    Self.pending = shortcut.type
    return false
  }

  public func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem,
                          completionHandler: @escaping (Bool) -> Void) {
    Self.pending = shortcutItem.type
    Self.listener?.sendEvent("onShortcut")
    completionHandler(true)
  }
}

public final class K2FShortcutsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("K2FShortcuts")
    Events("onShortcut")

    AsyncFunction("takePending") { [weak self] () -> String? in
      MainActor.assumeIsolated {
        K2FShortcutSubscriber.listener = self
        defer { K2FShortcutSubscriber.pending = nil }
        return K2FShortcutSubscriber.pending
      }
    }.runOnQueue(.main)

    AsyncFunction("setItems") { (items: [Shortcut]) in
      MainActor.assumeIsolated {
        UIApplication.shared.shortcutItems = items.prefix(4).map { item in
          UIApplicationShortcutItem(type: item.id, localizedTitle: item.title, localizedSubtitle: nil,
            icon: UIApplicationShortcutIcon(systemImageName: item.icon), userInfo: nil)
        }
      }
    }.runOnQueue(.main)
  }
}
