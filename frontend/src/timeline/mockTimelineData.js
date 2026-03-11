import cameraSvg from '../assets/camera.svg';
import 풍경1 from '../assets/풍경1.jpg';
import 풍경2 from '../assets/풍경2.jpg';
import 풍경3 from '../assets/풍경3.jpg';
import 풍경4 from '../assets/풍경4.jpg';
import 풍경5 from '../assets/풍경5.jpg';
import 풍경6 from '../assets/풍경6.jpg';
import 풍경7 from '../assets/풍경7.jpg';
import 풍경8 from '../assets/풍경8.jpg';
import 풍경9 from '../assets/풍경9.jpg';
import 풍경10 from '../assets/풍경10.jpg';

export const initialTimelineData = [
    {
        id: 1,
        date: '2026.07.25',
        summaryText: '토모다치 여름 바다 산책',
        images: [풍경1, 풍경2, 풍경3, 풍경4],
        imageIcon: cameraSvg,
        imageText: '사진 업로드 하러가기',
        iconUrl: 'cafe',
        title: '해운대 카페',
        time: '14:30',
        address: '부산 해운대구 달맞이길 123',
        displayAddress: '해운대 카페 (부산 해운대구 달맞이길 123)',
        location: {
            lat: 35.158728,
            lng: 129.160384,
        },
        amount: '-₩12,500',
        description: '바다가 보이는 창가 자리에 앉아 여유롭게 쉬었던 오후.',
        hashtags: ['#해운대', '#카페', '#바다'],
        comments: [
            {
                id: 1,
                author: '김토모',
                text: '노을 질 때 다시 오고 싶은 곳이었어요.',
                date: '2026.07.25',
                time: '14:45',
            },
            {
                id: 2,
                author: '이지우',
                text: '첫 사진 구도가 정말 좋다.',
                date: '2026.07.25',
                time: '15:10',
            },
        ],
    },
    {
        id: 2,
        date: '2026.07.25',
        summaryText: '토모다치 여름 바다 산책',
        images: [],
        imageIcon: cameraSvg,
        imageText: '사진 업로드 하러가기',
        iconUrl: 'beach',
        title: '청사포 정류장',
        time: '16:00',
        address: '부산 해운대구 청사포로 58',
        displayAddress: '청사포 정류장 (부산 해운대구 청사포로 58)',
        location: {
            lat: 35.159962,
            lng: 129.191308,
        },
        amount: '-₩0,000',
        description: '잠깐 멈춰 서서 바닷바람을 쐬고 사진만 남긴 포인트.',
        hashtags: ['#청사포', '#산책', '#바다'],
        comments: [],
    },
    {
        id: 3,
        date: '2026.07.25',
        summaryText: '토모다치 여름 바다 산책',
        images: [풍경5, 풍경6, 풍경7, 풍경8, 풍경9, 풍경10],
        imageIcon: cameraSvg,
        imageText: '사진 업로드 하러가기',
        iconUrl: 'dessert',
        title: '송정 디저트바',
        time: '18:00',
        address: '부산 해운대구 송정해변로 24',
        displayAddress: '송정 디저트바 (부산 해운대구 송정해변로 24)',
        location: {
            lat: 35.178483,
            lng: 129.199455,
        },
        amount: '-₩28,000',
        description: '해가 질 무렵 마지막으로 들른 디저트바. 사진이 가장 많이 남은 장소.',
        hashtags: ['#송정', '#디저트', '#노을'],
        comments: [
            {
                id: 3,
                author: '박하늘',
                text: '케이크가 생각보다 훨씬 맛있었어요.',
                date: '2026.07.25',
                time: '18:30',
            },
        ],
    },
    {
        id: 4,
        date: '2026.07.23',
        summaryText: '주말 광안리 나들이',
        images: [풍경2, 풍경5, 풍경7],
        imageIcon: cameraSvg,
        imageText: '사진 업로드 하러가기',
        iconUrl: 'bridge',
        title: '광안리 해변 산책',
        time: '11:00',
        address: '부산 수영구 광안해변로 219',
        displayAddress: '광안리 해변 산책 (부산 수영구 광안해변로 219)',
        location: {
            lat: 35.153169,
            lng: 129.118666,
        },
        amount: '-₩15,000',
        description: '브런치 후 광안대교가 보이는 쪽으로 길게 걸었던 오전 코스.',
        hashtags: ['#광안리', '#산책', '#브런치'],
        comments: [],
    },
];
