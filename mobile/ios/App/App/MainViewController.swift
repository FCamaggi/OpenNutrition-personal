import Capacitor
import UIKit

/**
 * The app's own bridge view controller (Main.storyboard). Capacitor only loads the plugins
 * that come from npm packages by itself (packageClassList in capacitor.config.json); the ones that
 * live in the app are registered here, or the page finds none of them.
 *
 * The web view always starts on the bundled shell (capacitor://localhost, mobile/shell): the
 * server picker on the first start, afterwards a short hop to the saved server, or, when the phone
 * runs on its own, the bundled on-phone app (OnRouter). Everything the person sees on a server is
 * their own openNutrition server, with the native plugins reachable through window.Capacitor
 * (src/lib/client/native.ts on the server side), as in the Android app (MainActivity.java).
 */
class MainViewController: CAPBridgeViewController {
    override open func router() -> Router {
        return OnRouter()
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(OnServerPlugin())
        bridge?.registerPluginInstance(OnHealthPlugin())
        bridge?.registerPluginInstance(OnFilesPlugin())
        bridge?.registerPluginInstance(OnScanPlugin())
    }
}
