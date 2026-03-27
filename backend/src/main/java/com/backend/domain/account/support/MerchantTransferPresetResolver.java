package com.backend.domain.account.support;

import java.util.Map;

public final class MerchantTransferPresetResolver {

    private static final Map<String, MerchantTransferPreset> PRESETS_BY_ACCOUNT_NO = Map.of(
            "0019119232780315",
            new MerchantTransferPreset(
                    "CGV 대전탄방",
                    "대전 서구 문정로 85",
                    36.3470384080283,
                    127.388833434095
            ),
            "0010592825080703",
            new MerchantTransferPreset(
                    "파스쿠찌 유성온천역점",
                    "대전 유성구 계룡로 92",
                    36.3534744900415,
                    127.34059446686
            ),
            "0015194330678510",
            new MerchantTransferPreset(
                    "김희선제육짜글이",
                    "대전 유성구 도안대로589번길 7",
                    36.3527424177288,
                    127.340516189495
            ),
            "0016063852355059",
            new MerchantTransferPreset(
                    "도어이스케이프 NC대전유성점",
                    "대전 유성구 계룡로 119",
                    36.3537391187102,
                    127.344039589561
            )
    );

    private MerchantTransferPresetResolver() {
    }

    public static MerchantTransferPreset resolvePreset(String depositAccountNo, String fallbackName) {
        MerchantTransferPreset preset = PRESETS_BY_ACCOUNT_NO.get(depositAccountNo);
        if (preset != null) {
            return preset;
        }

        String title = normalizeTitle(fallbackName);
        return new MerchantTransferPreset(title, title, null, null);
    }

    public static String resolveTitle(String depositAccountNo, String fallbackName) {
        MerchantTransferPreset preset = PRESETS_BY_ACCOUNT_NO.get(depositAccountNo);
        if (preset != null) {
            return preset.title();
        }

        return normalizeTitle(fallbackName);
    }

    private static String normalizeTitle(String fallbackName) {
        if (fallbackName == null || fallbackName.isBlank()) {
            return "상점 결제";
        }
        return fallbackName;
    }

    public record MerchantTransferPreset(
            String title,
            String roadAddress,
            Double latitude,
            Double longitude
    ) {
        public String address() {
            return roadAddress;
        }
    }
}
