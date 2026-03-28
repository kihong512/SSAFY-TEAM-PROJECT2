import { describe, expect, it } from 'vitest';
import {
    buildRouletteResults,
    generateRandomSplitAmounts,
    normalizeSplitResults,
} from './splitExpenseRandom';

describe('splitExpenseRandom', () => {
    it('랜덤 금액 배열의 합계를 항상 총액과 맞춘다', () => {
        const randomValues = [0.12, 0.73, 0.48, 0.91, 0.37, 0.65, 0.24, 0.58, 0.84, 0.03];
        let index = 0;
        const random = () => {
            const value = randomValues[index % randomValues.length];
            index += 1;
            return value;
        };

        const splits = generateRandomSplitAmounts(100000, 7, random);

        expect(splits).toHaveLength(7);
        expect(splits.reduce((sum, amount) => sum + amount, 0)).toBe(100000);
    });

    it('모자란 합계를 총액에 맞게 보정한다', () => {
        const results = [
            { id: 9, amount: 39031 },
            { id: 5, amount: 20019 },
            { id: 8, amount: 5363 },
            { id: 4, amount: 5363 },
            { id: 10, amount: 619 },
            { id: 7, amount: 619 },
            { id: 6, amount: 15424 },
        ];

        const normalized = normalizeSplitResults(results, 100000);

        expect(normalized.reduce((sum, member) => sum + member.amount, 0)).toBe(100000);
        expect(normalized.every((member) => member.amount >= 0)).toBe(true);
    });

    it('룰렛 결과를 만들 때 총액을 잃지 않는다', () => {
        const activeMembers = [
            { id: 4, userId: 104, name: 'A', avatar: null },
            { id: 5, userId: 105, name: 'B', avatar: null },
            { id: 6, userId: 106, name: 'C', avatar: null },
            { id: 7, userId: 107, name: 'D', avatar: null },
            { id: 8, userId: 108, name: 'E', avatar: null },
            { id: 9, userId: 109, name: 'F', avatar: null },
            { id: 10, userId: 110, name: 'G', avatar: null },
        ];
        const memberPositions = [9, 5, 8, 4, 10, 7, 6];
        const panelAmounts = [39031, 20019, 5363, 5363, 619, 619, 28986];

        const results = buildRouletteResults(activeMembers, memberPositions, panelAmounts, 847);

        expect(results).toHaveLength(7);
        expect(results.reduce((sum, member) => sum + member.amount, 0)).toBe(100000);
    });
});
