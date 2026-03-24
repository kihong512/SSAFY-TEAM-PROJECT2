import { apiRequestWithRefresh } from '../lib/apiClient';

const AI_TIMEOUT_MS = 60_000; // AI 분석은 최대 60초 허용

export function generateAiContent(images) {
    const formData = new FormData();
    images.forEach((img) => formData.append('images', img));
    return apiRequestWithRefresh('/api/v1/ai/timeline-content', {
        method: 'POST',
        body: formData,
        timeoutMs: AI_TIMEOUT_MS,
    });
}
