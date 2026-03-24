/**
 * UI 테스트를 위한 목데이터 생성 모듈
 */

const AVATARS = [
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Sheba',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Jasper',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Milo',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Snuggles',
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯'
];

const NAMES = [
    '김철수', '이영희', '박지민', '최수호', '정다은', '강민호', '윤서준', '임지우', '한승우', '오지현',
    '송하준', '권유진', '황건우', '안소희', '전재현', '홍나래', '류준서', '고은비', '문태양', '배이슬'
];

export const generateMockMembers = (count = 30) => {
    const mockMembers = [];
    for (let i = 1; i <= count; i++) {
        const nameIdx = i % NAMES.length;
        const avatarIdx = i % AVATARS.length;
        mockMembers.push({
            meetingMemberId: 1000 + i,
            userName: `${NAMES[nameIdx]}${i > NAMES.length ? Math.floor(i/NAMES.length) : ''}`,
            profileImageUrl: AVATARS[avatarIdx]
        });
    }
    return mockMembers;
};
