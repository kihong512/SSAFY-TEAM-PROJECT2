export const BANK_OPTIONS = [
    { code: '001', name: '한국은행', shortName: '한국', color: '#013e9a' },
    { code: '088', name: '신한은행', shortName: '신한', color: '#0046ff' },
    { code: '004', name: '국민은행', shortName: '국민', color: '#ffbc00' },
    { code: '090', name: '카카오뱅크', shortName: '카카오', color: '#fee500' },
    { code: '020', name: '우리은행', shortName: '우리', color: '#2d79ca' },
    { code: '081', name: '하나은행', shortName: '하나', color: '#009490' },
    { code: '011', name: '농협은행', shortName: '농협', color: '#009f40' },
];

export function findBankByCode(code) {
    return BANK_OPTIONS.find((bank) => bank.code === String(code ?? '')) ?? null;
}

export function getBankNameByCode(code, fallback = '은행 미확인') {
    return findBankByCode(code)?.name ?? fallback;
}
