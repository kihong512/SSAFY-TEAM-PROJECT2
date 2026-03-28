const toSafeInteger = (value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return 0;
    }
    return Math.floor(parsed);
};

const mod = (value, base) => ((value % base) + base) % base;

const shuffle = (items, random = Math.random) => {
    const nextItems = [...items];
    for (let i = nextItems.length - 1; i > 0; i -= 1) {
        const swapIndex = Math.floor(random() * (i + 1));
        [nextItems[i], nextItems[swapIndex]] = [nextItems[swapIndex], nextItems[i]];
    }
    return nextItems;
};

export function generateRandomSplitAmounts(total, count, random = Math.random) {
    const safeTotal = toSafeInteger(total);
    const safeCount = Math.max(0, Math.floor(Number(count) || 0));

    if (safeCount <= 0) {
        return [];
    }
    if (safeCount === 1) {
        return [safeTotal];
    }

    const points = Array.from({ length: safeCount - 1 }, () => Math.floor(random() * (safeTotal + 1)));
    points.sort((a, b) => a - b);

    const amounts = [];
    let previousPoint = 0;

    points.forEach((point) => {
        amounts.push(point - previousPoint);
        previousPoint = point;
    });

    amounts.push(safeTotal - previousPoint);

    return shuffle(amounts, random);
}

export function normalizeSplitResults(results, totalAmount) {
    const safeTotal = toSafeInteger(totalAmount);
    const normalizedResults = results.map((result) => ({
        ...result,
        amount: toSafeInteger(result.amount),
    }));

    if (normalizedResults.length === 0) {
        return normalizedResults;
    }

    const currentTotal = normalizedResults.reduce((sum, result) => sum + result.amount, 0);
    let diff = safeTotal - currentTotal;

    if (diff === 0) {
        return normalizedResults;
    }

    if (diff > 0) {
        const lastIndex = normalizedResults.length - 1;
        normalizedResults[lastIndex] = {
            ...normalizedResults[lastIndex],
            amount: normalizedResults[lastIndex].amount + diff,
        };
        return normalizedResults;
    }

    const indexesByAmount = normalizedResults
        .map((result, index) => ({ index, amount: result.amount }))
        .sort((left, right) => right.amount - left.amount);

    for (const { index } of indexesByAmount) {
        if (diff === 0) {
            break;
        }

        const deductible = Math.min(normalizedResults[index].amount, Math.abs(diff));
        normalizedResults[index] = {
            ...normalizedResults[index],
            amount: normalizedResults[index].amount - deductible,
        };
        diff += deductible;
    }

    return normalizedResults;
}

export function buildRouletteResults(activeMembers, memberPositions, panelAmounts, rotationDegrees) {
    const memberMap = new Map(activeMembers.map((member) => [member.id, member]));
    const participantCount = memberPositions.length;

    if (participantCount === 0 || panelAmounts.length !== participantCount) {
        return [];
    }

    const sliceAngle = 360 / participantCount;
    const normalizedRotation = mod(rotationDegrees, 360);

    const results = memberPositions
        .map((memberId, seatIndex) => {
            const member = memberMap.get(memberId);
            if (!member) {
                return null;
            }

            const relativeAngle = mod((seatIndex * sliceAngle) - normalizedRotation, 360);
            const panelIndex = Math.min(
                participantCount - 1,
                Math.floor(relativeAngle / sliceAngle),
            );

            return {
                id: member.id,
                userId: member.userId,
                name: member.name,
                avatar: member.avatar,
                amount: toSafeInteger(panelAmounts[panelIndex]),
            };
        })
        .filter(Boolean);

    const totalAmount = panelAmounts.reduce((sum, amount) => sum + toSafeInteger(amount), 0);
    return normalizeSplitResults(results, totalAmount);
}
