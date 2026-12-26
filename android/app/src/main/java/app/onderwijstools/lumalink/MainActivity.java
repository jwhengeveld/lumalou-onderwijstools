package app.onderwijstools.lumalink;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LumaNativeAdsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
