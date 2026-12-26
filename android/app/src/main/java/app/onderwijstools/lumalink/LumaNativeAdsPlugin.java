package app.onderwijstools.lumalink;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.VideoOptions;
import com.google.android.gms.ads.nativead.AdChoicesView;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdOptions;
import com.google.android.gms.ads.nativead.NativeAdView;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Subtle, dark-nursery themed Google AdMob Native Advanced bar with EU UMP GDPR consent.
 * - Uses silent, G-rated ads only.
 * - Automatically uses Google's official test Native Ad Unit ID in debug builds.
 * - Immediately removed & destroyed when the parent makes any voluntary donation.
 */
@CapacitorPlugin(name = "LumaNativeAds")
public class LumaNativeAdsPlugin extends Plugin {
    private static final String TAG = "LumaNativeAds";
    private static final String LIVE_NATIVE_AD_UNIT_ID = "ca-app-pub-6214957458933785/9200847253";
    private static final String TEST_NATIVE_AD_UNIT_ID = "ca-app-pub-3940256099942544/2247696110";
    private static final int AD_BAR_HEIGHT_DP = 61;

    private final AtomicBoolean mobileAdsStarted = new AtomicBoolean(false);
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private NativeAd currentNativeAd = null;
    private ViewGroup adContainer = null;
    private boolean adRequested = false;
    private boolean adDisabled = false;

    @PluginMethod
    public void showNativeAd(PluginCall call) {
        adDisabled = false;
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(makeStatus(false, 0));
            return;
        }

        mainHandler.post(() -> {
            if (adContainer != null && currentNativeAd != null) {
                adContainer.setVisibility(View.VISIBLE);
                notifyLayout(true, AD_BAR_HEIGHT_DP);
                call.resolve(makeStatus(true, AD_BAR_HEIGHT_DP));
                return;
            }
            requestConsentThenLoad(activity);
            call.resolve(makeStatus(false, 0));
        });
    }

    @PluginMethod
    public void hideNativeAd(PluginCall call) {
        adDisabled = true;
        adRequested = false;
        mainHandler.post(() -> {
            destroyAdView();
            notifyLayout(false, 0);
            call.resolve(makeStatus(false, 0));
        });
    }

    private void requestConsentThenLoad(Activity activity) {
        if (adDisabled || adRequested) return;
        adRequested = true;

        ConsentRequestParameters params = new ConsentRequestParameters.Builder()
                .setTagForUnderAgeOfConsent(false)
                .build();

        ConsentInformation consentInfo = UserMessagingPlatform.getConsentInformation(activity);
        consentInfo.requestConsentInfoUpdate(
                activity,
                params,
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, formError -> {
                    if (formError != null) {
                        Log.w(TAG, "UMP form error: " + formError.getMessage());
                    }
                    if (!adDisabled && consentInfo.canRequestAds()) {
                        initAndLoadAd(activity);
                    } else {
                        adRequested = false;
                    }
                }),
                requestError -> {
                    Log.w(TAG, "UMP update error: " + requestError.getMessage());
                    if (!adDisabled && consentInfo.canRequestAds()) {
                        initAndLoadAd(activity);
                    } else {
                        adRequested = false;
                    }
                }
        );

        if (!adDisabled && consentInfo.canRequestAds()) {
            initAndLoadAd(activity);
        }
    }

    private void initAndLoadAd(Activity activity) {
        if (adDisabled) return;

        if (mobileAdsStarted.compareAndSet(false, true)) {
            RequestConfiguration config = new RequestConfiguration.Builder()
                    .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                    .build();
            MobileAds.setRequestConfiguration(config);
            MobileAds.initialize(activity, status -> loadNativeAd(activity));
        } else {
            loadNativeAd(activity);
        }
    }

    private void loadNativeAd(Activity activity) {
        if (adDisabled || activity.isFinishing() || activity.isDestroyed()) return;
        if (currentNativeAd != null) return;

        boolean isDebuggable = (activity.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        String adUnitId = isDebuggable ? TEST_NATIVE_AD_UNIT_ID : LIVE_NATIVE_AD_UNIT_ID;

        VideoOptions videoOptions = new VideoOptions.Builder()
                .setStartMuted(true)
                .build();

        NativeAdOptions adOptions = new NativeAdOptions.Builder()
                .setVideoOptions(videoOptions)
                .setAdChoicesPlacement(NativeAdOptions.ADCHOICES_TOP_RIGHT)
                .setReturnUrlsForImageAssets(false)
                .build();

        AdLoader adLoader = new AdLoader.Builder(activity, adUnitId)
                .forNativeAd(nativeAd -> {
                    if (adDisabled || activity.isFinishing() || activity.isDestroyed()) {
                        nativeAd.destroy();
                        return;
                    }
                    mainHandler.post(() -> attachNativeAd(activity, nativeAd));
                })
                .withAdListener(new AdListener() {
                    @Override
                    public void onAdFailedToLoad(LoadAdError error) {
                        Log.w(TAG, "Native ad failed to load: " + error.getMessage());
                        adRequested = false;
                        notifyLayout(false, 0);
                    }
                })
                .withNativeAdOptions(adOptions)
                .build();

        adLoader.loadAd(new AdRequest.Builder().build());
    }

    private void attachNativeAd(Activity activity, NativeAd nativeAd) {
        destroyAdView();
        currentNativeAd = nativeAd;

        ViewGroup root = activity.findViewById(android.R.id.content);
        if (root == null) return;

        FrameLayout wrapper = new FrameLayout(activity);
        FrameLayout.LayoutParams wrapperParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
        );
        wrapper.setLayoutParams(wrapperParams);

        NativeAdView adView = (NativeAdView) LayoutInflater.from(activity)
                .inflate(R.layout.view_native_ad_bar, wrapper, false);

        TextView headlineView = adView.findViewById(R.id.ad_headline);
        TextView bodyView = adView.findViewById(R.id.ad_body);
        ImageView iconView = adView.findViewById(R.id.ad_app_icon);
        Button ctaView = adView.findViewById(R.id.ad_call_to_action);
        AdChoicesView adChoicesView = adView.findViewById(R.id.ad_choices_view);

        adView.setHeadlineView(headlineView);
        adView.setBodyView(bodyView);
        adView.setIconView(iconView);
        adView.setCallToActionView(ctaView);
        adView.setAdChoicesView(adChoicesView);

        headlineView.setText(nativeAd.getHeadline() != null ? nativeAd.getHeadline() : "");

        String secondary = nativeAd.getBody();
        if (secondary == null || secondary.trim().isEmpty()) {
            secondary = nativeAd.getAdvertiser();
        }
        if (secondary != null && !secondary.trim().isEmpty()) {
            bodyView.setText(secondary);
            bodyView.setVisibility(View.VISIBLE);
        } else {
            bodyView.setVisibility(View.GONE);
        }

        if (nativeAd.getIcon() != null && nativeAd.getIcon().getDrawable() != null) {
            iconView.setImageDrawable(nativeAd.getIcon().getDrawable());
            iconView.setVisibility(View.VISIBLE);
        } else {
            iconView.setVisibility(View.GONE);
        }

        if (nativeAd.getCallToAction() != null && !nativeAd.getCallToAction().trim().isEmpty()) {
            ctaView.setText(nativeAd.getCallToAction());
            ctaView.setVisibility(View.VISIBLE);
        } else {
            ctaView.setVisibility(View.GONE);
        }

        adView.setNativeAd(nativeAd);
        wrapper.addView(adView);

        ViewCompat.setOnApplyWindowInsetsListener(wrapper, (v, insets) -> {
            Insets navBars = insets.getInsets(WindowInsetsCompat.Type.navigationBars());
            v.setPadding(0, 0, 0, navBars.bottom);
            return insets;
        });

        root.addView(wrapper);
        ViewCompat.requestApplyInsets(wrapper);
        adContainer = wrapper;
        notifyLayout(true, AD_BAR_HEIGHT_DP);
    }

    private void destroyAdView() {
        if (adContainer != null) {
            ViewGroup parent = (ViewGroup) adContainer.getParent();
            if (parent != null) parent.removeView(adContainer);
            adContainer = null;
        }
        if (currentNativeAd != null) {
            currentNativeAd.destroy();
            currentNativeAd = null;
        }
    }

    private JSObject makeStatus(boolean visible, int heightDp) {
        JSObject obj = new JSObject();
        obj.put("visible", visible);
        obj.put("heightDp", heightDp);
        return obj;
    }

    private void notifyLayout(boolean visible, int heightDp) {
        notifyListeners("adLayoutChanged", makeStatus(visible, heightDp));
    }

    @Override
    protected void handleOnDestroy() {
        destroyAdView();
        super.handleOnDestroy();
    }
}
