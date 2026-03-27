export const MERCHANT_PAYMENT_CATALOG = [
    {
        merchantKey: 'cgv',
        menuLabel: 'CGV',
        merchantName: 'CGV 대전탄방',
        categoryName: '관광',
        bankCode: '001',
        bankName: 'SSAFY은행',
        accountNo: '0019119232780315',
        products: [
            { productId: 'cgv-2d-1', productName: '2D 일반 1인', amount: 15000 },
            { productId: 'cgv-2d-2', productName: '2D 일반 2인', amount: 30000 },
        ],
    },
    {
        merchantKey: 'cafe',
        menuLabel: '카페',
        merchantName: '파스쿠찌 유성온천역점',
        categoryName: '카페',
        bankCode: '001',
        bankName: 'SSAFY은행',
        accountNo: '0010592825080703',
        products: [
            { productId: 'cafe-americano-2', productName: '아메리카노 2잔', amount: 9000 },
            { productId: 'cafe-dessert-set', productName: '디저트 세트', amount: 16000 },
        ],
    },
    {
        merchantKey: 'restaurant',
        menuLabel: '음식점',
        merchantName: '김희선제육짜글이',
        categoryName: '식사',
        bankCode: '001',
        bankName: 'SSAFY은행',
        accountNo: '0015194330678510',
        products: [
            { productId: 'restaurant-lunch-2', productName: '점심 2인', amount: 24000 },
            { productId: 'restaurant-dinner-2', productName: '저녁 2인', amount: 42000 },
        ],
    },
    {
        merchantKey: 'escape-room',
        menuLabel: '방탈출',
        merchantName: '도어이스케이프 NC대전유성점',
        categoryName: '관광',
        bankCode: '001',
        bankName: 'SSAFY은행',
        accountNo: '0016063852355059',
        products: [
            { productId: 'escape-room-2', productName: '2인 이용권', amount: 44000 },
            { productId: 'escape-room-4', productName: '4인 이용권', amount: 88000 },
        ],
    },
];

export function getMerchantByKey(merchantKey) {
    return MERCHANT_PAYMENT_CATALOG.find((merchant) => merchant.merchantKey === merchantKey) ?? null;
}

export function maskMerchantAccountNo(accountNo) {
    const value = String(accountNo ?? '').replace(/\s+/g, '');

    if (value.length <= 8) {
        return value;
    }

    return `${value.slice(0, 3)}-${'*'.repeat(Math.max(value.length - 7, 4))}-${value.slice(-4)}`;
}
