// Rejestruje widgety z src/widgets/list.json oraz przezroczysty ekran z pytaniem (QuickActivity)
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs'), path = require('path');
const withLib = require('react-native-android-widget/app.plugin.js').default;
const LIST = require('../src/widgets/list.json');
const dp = n => `${[0, 40, 110, 180, 250][n]}dp`;
const JAVA = pkg => `package ${pkg};

import android.os.Bundle;
import com.facebook.react.ReactActivity;
import com.facebook.react.ReactActivityDelegate;
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.facebook.react.defaults.DefaultReactActivityDelegate;

public class QuickActivity extends ReactActivity {
  @Override protected void onCreate(Bundle state) { super.onCreate(null); }
  @Override protected String getMainComponentName() { return "Quick"; }
  @Override protected ReactActivityDelegate createReactActivityDelegate() {
    return new DefaultReactActivityDelegate(this, getMainComponentName(), DefaultNewArchitectureEntryPoint.getFabricEnabled()) {
      @Override protected Bundle getLaunchOptions() {
        Bundle b = new Bundle();
        b.putString("path", getIntent() == null ? "" : getIntent().getDataString());
        return b;
      }
    };
  }
}
`;
const STYLE = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="QuickTheme" parent="AppTheme">
    <item name="android:windowIsTranslucent">true</item>
    <item name="android:windowBackground">@android:color/transparent</item>
    <item name="android:colorBackgroundCacheHint">@null</item>
    <item name="android:windowNoTitle">true</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
    <item name="android:windowAnimationStyle">@android:style/Animation.Toast</item>
  </style>
</resources>
`;
module.exports = config => {
  config = withLib(config, {
    fonts: ['./node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'],
    widgets: LIST.map(x => ({
      name: x.name, label: x.label, description: x.description, minWidth: dp(x.w), minHeight: dp(x.h), targetCellWidth: x.w, targetCellHeight: x.h,
      resizeMode: 'horizontal|vertical', updatePeriodMillis: 3600000, previewImage: `./assets/widgets/${x.name.toLowerCase()}.png`,
      ...(x.goal ? { widgetFeatures: 'reconfigurable' } : {}),
    })),
  });
  config = withAndroidManifest(config, c => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    app.activity = (app.activity ?? []).filter(a => a.$['android:name'] !== '.QuickActivity');
    app.activity.push({
      $: { 'android:name': '.QuickActivity', 'android:exported': 'true', 'android:theme': '@style/QuickTheme', 'android:taskAffinity': '', 'android:excludeFromRecents': 'true', 'android:noHistory': 'true', 'android:windowSoftInputMode': 'adjustResize', 'android:configChanges': 'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode|smallestScreenSize' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }], category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }], data: [{ $: { 'android:scheme': 'dlasiebie' } }] }],
    });
    return c;
  });
  return withDangerousMod(config, ['android', c => {
    const main = path.join(c.modRequest.platformProjectRoot, 'app/src/main'), pkg = c.android.package, java = path.join(main, 'java', ...pkg.split('.')), res = path.join(main, 'res/values');
    fs.mkdirSync(java, { recursive: true }); fs.mkdirSync(res, { recursive: true });
    fs.writeFileSync(path.join(java, 'QuickActivity.java'), JAVA(pkg)); fs.writeFileSync(path.join(res, 'quick.xml'), STYLE);
    return c;
  }]);
};
