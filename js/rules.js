/*
 * rules.js - the pure rules of the game. No state, no DOM.
 */
(function (global) {
  'use strict';

  const Cards = global.Cards;

  /**
   * Everything that depends on how many are playing. The whole deck is dealt at
   * every count. The app seats four; the printed rulebook reads all of it.
   *
   *   hand         cards dealt to each noble
   *   errands      agents sent out as a pledge, face down
   *   nights       a season: two nights as steward for everyone at the table
   *   foolsErrand  favour for a Fool's errand kept: two for every Fool sent
   *   sway         how many kept their pledge last night -> who holds sway
   *   leaveOut     Whispers returned to the box
   */
  const SETUPS = {
    3: { hand: 20, errands: 5, nights: 6, foolsErrand: 10,
      sway: ['C', 'D', 'H', 'S'],
      leaveOut: ['understudy', 'modest'] },
    4: { hand: 15, errands: 4, nights: 8, foolsErrand: 8,
      sway: ['C', 'D', 'H', 'S', null],
      leaveOut: [] },
    5: { hand: 12, errands: 3, nights: 10, foolsErrand: 6,
      sway: ['C', 'D', 'H', 'S', null, null],
      leaveOut: ['blackmailed', 'debtor', 'kingmaker', 'saboteur'] },
    6: { hand: 10, errands: 2, nights: 12, foolsErrand: 4,
      sway: ['C', 'C', 'D', 'H', 'S', null, null],
      leaveOut: ['blackmailed', 'debtor', 'kingmaker', 'saboteur'] }
  };
  for (const count of Object.keys(SETUPS)) {
    const setup = SETUPS[count];
    setup.audiences = setup.hand - setup.errands;
    // The most a set of errands can promise, and the most of that the court
    // can actually give.
    setup.highestPledge = setup.errands * Cards.BID_VALUE.S;
  }

  const PLAYER_COUNT = 4;
  const HAND_SIZE = SETUPS[PLAYER_COUNT].hand;      // cards dealt to each noble
  const BID_CARDS = SETUPS[PLAYER_COUNT].errands;   // agents sent out, face down
  const TRICKS_PER_HAND = SETUPS[PLAYER_COUNT].audiences;

  // The last night of a season has a name, whatever its number.
  const SEASON_LENGTH = SETUPS[PLAYER_COUNT].nights;
  const LAST_NIGHT = 'the Reckoning';

  // A noble this far or further behind the leader is given two Whispers to
  // choose from rather than one.
  const SECOND_WHISPER_GAP = 10;

  // How many nobles kept their pledge last night -> who holds sway this one.
  const SWAY_LADDER = SETUPS[PLAYER_COUNT].sway;

  /**
   * A pledge is the sum of the four face-down agents, ranks ignored. Four
   * Assassins come to twelve, one more than the court has to give: promise
   * that and you have already broken your word. Overreaching is punished by
   * the scoring, not forbidden by the rules.
   *
   * Where an agent can cost a promise rather than make one, a set that comes to
   * nothing or less pledges nothing; there is no promising the court a negative
   * number of audiences.
   */
  function bidFromCards(cards) {
    return Math.max(0, Cards.bidValueOf(cards));
  }

  /** Fools required in an errand before a pledge of nothing counts as meant. */
  const FOOLS_ERRAND_SIZE = BID_CARDS;

  /**
   * Whether an errand of nothing is a Fool's errand -- the whole errand given
   * over to Fools -- rather than a hollow promise, which is any other set that
   * merely happens to add up to nought or below. The two pay very differently.
   */
  function isFoolsErrand(cards) {
    return cards.filter((card) => card.suit === 'C').length >= FOOLS_ERRAND_SIZE;
  }

  /** The largest pledge that can actually be kept. */
  const KEEPABLE_MAX = TRICKS_PER_HAND;

  /** Cards a player is allowed to play: must follow the led suit when able. */
  function legalPlays(hand, ledSuit) {
    if (!ledSuit) return hand.slice();
    const followers = hand.filter((card) => card.suit === ledSuit);
    return followers.length > 0 ? followers : hand.slice();
  }

  /**
   * Which play wins the trick.
   * plays: [{ player, card }] in the order they were played, index 0 led.
   * trump: suit letter, or null for No Trump.
   *
   * The deck strikes some ranks as many as five times, so two agents of the
   * same kind can meet on the same rank. The audience then goes to whoever
   * played second: the later word is the one the court remembers. A ruling
   * agent still beats a lesser kind whatever its rank, so the tie can only
   * ever be settled inside a single kind.
   */
  function trickWinner(plays, trump) {
    if (!plays.length) return null;
    let best = plays[0];
    for (const play of plays.slice(1)) {
      const card = play.card;
      const bestCard = best.card;
      const cardIsTrump = trump !== null && card.suit === trump;
      const bestIsTrump = trump !== null && bestCard.suit === trump;
      if (cardIsTrump && !bestIsTrump) {
        best = play;
      } else if (cardIsTrump === bestIsTrump) {
        // Same category. The card currently winning is either trump or the led
        // suit, so only a higher card of that same suit can take it.
        if (card.suit === bestCard.suit && card.value >= bestCard.value) best = play;
      }
    }
    return best;
  }

  // Added to a pledge kept exactly, on top of 2 an audience, and paid on its
  // own to a hollow promise.
  const FLAT_BONUS = 1;
  // A Fool's errand kept: four Fools sent out and not one audience taken.
  const FOOLS_ERRAND_PAY = SETUPS[PLAYER_COUNT].foolsErrand;

  /**
   * Favour for one noble at the end of a night.
   *
   *   Fool's errand kept: FOOLS_ERRAND_PAY.
   *   hollow promise kept: FLAT_BONUS, and no more.
   *   either of them broken: 2 lost for every audience taken.
   *   pledge kept exactly: FLAT_BONUS, plus 2 an audience.
   *   pledge missed: the pledge itself, less 2 for every audience off it -- so
   *          falling short and overshooting cost the same, and there is nothing
   *          to be had by under-promising on purpose.
   */
  function scoreHand(bid, tricksWon, isFoolsErrand) {
    if (bid === 0) {
      if (tricksWon === 0) return isFoolsErrand ? FOOLS_ERRAND_PAY : FLAT_BONUS;
      return -2 * tricksWon;
    }
    if (tricksWon === bid) return FLAT_BONUS + 2 * tricksWon;
    return bid - 2 * Math.abs(bid - tricksWon);
  }

  function madeBid(bid, tricksWon) {
    return bid === tricksWon;
  }

  /** Who holds sway next night, from the number of nobles who kept their pledge. */
  function trumpForNextHand(madeCount) {
    return SWAY_LADDER[Math.max(0, Math.min(PLAYER_COUNT, madeCount))];
  }

  function trumpLabel(trump) {
    return trump === null ? 'No Sway' : Cards.SUIT_ROLE_PLURAL[trump];
  }

  /** Seat to the left (clockwise) of the given seat. */
  function leftOf(seat) {
    return (seat + 1) % PLAYER_COUNT;
  }

  /** Seat to the right (anticlockwise), who plays into you rather than after you. */
  function rightOf(seat) {
    return (seat + PLAYER_COUNT - 1) % PLAYER_COUNT;
  }

  /** Combined rank value of the four face-down bid cards. */
  function bidCardValue(row) {
    return row.bidCards.reduce((total, card) => total + card.value, 0);
  }

  // Applied in order when two players finish the last hand on the same total.
  const TIE_BREAKERS = [
    { label: 'more points that hand', value: (row) => row.points },
    { label: 'the higher bid', value: (row) => row.bid },
    { label: 'higher-ranked bid cards', value: bidCardValue }
  ];

  /** Ranking used for the final standings: total first, then the tie-breakers. */
  function compareForWin(a, b) {
    if (b.total !== a.total) return b.total - a.total;
    for (const breaker of TIE_BREAKERS) {
      const difference = breaker.value(b) - breaker.value(a);
      if (difference !== 0) return difference;
    }
    return 0;
  }

  /**
   * Decide the game from the rows of the final hand. The highest total wins.
   * If two players end level, the winner is the one who scored more points that
   * hand; failing that the higher bid; failing that the higher combined rank of
   * their four bid cards.
   */
  function decideWinner(rows) {
    const bestTotal = Math.max.apply(null, rows.map((row) => row.total));
    let pool = rows.filter((row) => row.total === bestTotal);
    const wasTied = pool.length > 1;
    let reason = null;

    for (const breaker of TIE_BREAKERS) {
      if (pool.length === 1) break;
      const best = Math.max.apply(null, pool.map((row) => breaker.value(row)));
      const narrowed = pool.filter((row) => breaker.value(row) === best);
      if (narrowed.length < pool.length) reason = breaker.label;
      pool = narrowed;
    }

    return {
      winners: pool.map((row) => row.name),
      wasTied: wasTied,
      reason: pool.length === 1 ? reason : null
    };
  }

  global.Rules = {
    PLAYER_COUNT: PLAYER_COUNT,
    HAND_SIZE: HAND_SIZE,
    BID_CARDS: BID_CARDS,
    TRICKS_PER_HAND: TRICKS_PER_HAND,
    KEEPABLE_MAX: KEEPABLE_MAX,
    FOOLS_ERRAND_SIZE: FOOLS_ERRAND_SIZE,
    FLAT_BONUS: FLAT_BONUS,
    FOOLS_ERRAND_PAY: FOOLS_ERRAND_PAY,
    SEASON_LENGTH: SEASON_LENGTH,
    LAST_NIGHT: LAST_NIGHT,
    SECOND_WHISPER_GAP: SECOND_WHISPER_GAP,
    SETUPS: SETUPS,
    SWAY_LADDER: SWAY_LADDER,
    bidFromCards: bidFromCards,
    isFoolsErrand: isFoolsErrand,
    legalPlays: legalPlays,
    trickWinner: trickWinner,
    scoreHand: scoreHand,
    madeBid: madeBid,
    trumpForNextHand: trumpForNextHand,
    trumpLabel: trumpLabel,
    leftOf: leftOf,
    rightOf: rightOf,
    bidCardValue: bidCardValue,
    TIE_BREAKERS: TIE_BREAKERS,
    compareForWin: compareForWin,
    decideWinner: decideWinner
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
