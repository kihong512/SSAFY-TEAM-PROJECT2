import { describe, expect, it } from 'vitest';
import { shouldAllowGuardedInteraction } from './interactionGuards';

describe('shouldAllowGuardedInteraction', () => {
    it('입력 요소는 선택과 드래그 예외로 허용한다', () => {
        const input = document.createElement('input');

        expect(shouldAllowGuardedInteraction(input)).toBe(true);
    });

    it('선택 허용 속성이 있는 계좌번호 영역은 텍스트 노드여도 허용한다', () => {
        const wrapper = document.createElement('div');
        wrapper.setAttribute('data-selectable', 'true');
        const textNode = document.createTextNode('계좌번호 12345678901234');
        wrapper.appendChild(textNode);

        expect(shouldAllowGuardedInteraction(textNode)).toBe(true);
    });

    it('의도적으로 draggable을 켠 요소 내부는 허용한다', () => {
        const wrapper = document.createElement('div');
        wrapper.setAttribute('draggable', 'true');
        const image = document.createElement('img');
        wrapper.appendChild(image);

        expect(shouldAllowGuardedInteraction(image)).toBe(true);
    });

    it('일반 텍스트 영역은 차단 대상이다', () => {
        const wrapper = document.createElement('div');

        expect(shouldAllowGuardedInteraction(wrapper)).toBe(false);
    });
});
