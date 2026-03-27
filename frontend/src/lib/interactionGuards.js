const INTERACTION_ALLOW_SELECTOR = [
    'input',
    'textarea',
    'select',
    'option',
    '[contenteditable="true"]',
    '[data-selectable="true"]',
    '[draggable="true"]',
    '[data-drag-allow="true"]',
].join(', ');

function resolveElementFromTarget(target) {
    if (target instanceof Element) {
        return target;
    }

    if (target instanceof Node && target.nodeType === Node.TEXT_NODE) {
        return target.parentElement;
    }

    return null;
}

export function shouldAllowGuardedInteraction(target) {
    const element = resolveElementFromTarget(target);

    if (!element) {
        return false;
    }

    return Boolean(element.closest(INTERACTION_ALLOW_SELECTOR));
}

