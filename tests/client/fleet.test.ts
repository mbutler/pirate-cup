import { expect, it } from 'vitest';
import { renderFleet } from '../../src/client/ui/GameHud';
import { createInitialState } from '../../src/core/state/GameState';

function playerLabels(html: string) {
    return Array.from(html.matchAll(/<small>(P\d+)/g), (match) => match[1]);
}

it('keeps one fleet entry per captain after a hijack and a second wreck', () => {
    const state = createInitialState('fleet', { playerCount: 3 });
    const [first, second, third] = Object.values(state.ships);
    first.destroyed = true;
    second.ownerId = first.id;
    second.color = first.color;
    const fleet = {
        ships: [second, third, first],
        shipColors: state.config.shipColors,
        activePlayerId: second.id,
        winnerId: null,
        lapsToWin: 3,
        computerCaptains: [],
        personalities: {},
    };
    const displaced = {
        id: second.id,
        color: state.config.shipColors[1],
        positionId: second.positionId,
        captainHp: 8,
        boarderHp: 6,
        lapsCompleted: 1,
        actedTurn: 1,
    };
    const afloat = renderFleet({ ...fleet, displacedCrew: [displaced] });
    expect(afloat).toContain('Crew afloat · 14 health');
    expect(playerLabels(afloat)).toEqual(['P1', 'P3', 'P2']);

    // P2 retires without owning a wreck.
    const retired = renderFleet({ ...fleet, displacedCrew: [] });
    expect(playerLabels(retired)).toEqual(['P1', 'P3', 'P2']);
    expect(retired).toContain('blue <small>P2</small>');
    expect(retired).toContain('Out of race');

    // P1 then loses the captured hull too.
    second.destroyed = true;
    const finished = renderFleet({
        ...fleet,
        ships: [third, second, first],
        displacedCrew: [],
        activePlayerId: null,
        winnerId: third.id,
    });
    expect(playerLabels(finished)).toEqual(['P3', 'P1', 'P2']);
    expect(finished).toContain('Wrecked');
    expect(finished).toContain('Winner');
});

it('preserves the standings order of eliminated captains', () => {
    const state = createInitialState('order', { playerCount: 3 });
    const [first, second, third] = Object.values(state.ships);
    second.destroyed = true;
    third.destroyed = true;
    const fleet = renderFleet({
        ships: [first, third, second],
        shipColors: state.config.shipColors,
        activePlayerId: null,
        winnerId: first.id,
        lapsToWin: 3,
        computerCaptains: [],
        personalities: {},
        displacedCrew: [],
    });
    expect(playerLabels(fleet)).toEqual(['P1', 'P3', 'P2']);
});
