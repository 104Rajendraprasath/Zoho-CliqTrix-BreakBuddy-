const POINTS_MAP = {
    'Water': 10,
    'Stretch': 15,
    'Walk': 20,
    'Eye_Roll': 5,
    'Meditation': 25
};

const BADGE_RULES = [
    { id: 'beginner', name: 'First Step', points_needed: 10 },
    { id: 'hydrated', name: 'Hydrated Hero', points_needed: 50 },
    { id: 'ninja', name: 'Wellness Ninja', points_needed: 100 },
    { id: 'guru', name: 'Zen Master', points_needed: 500 }
];

module.exports = {
    getPoints: (activity) => {
        return POINTS_MAP[activity] || 10;
    },
    checkNewBadge: (currentTotal, pointsJustEarned) => {
        const newTotal = currentTotal + pointsJustEarned;
        const badge = BADGE_RULES.find(b => 
            currentTotal < b.points_needed && newTotal >= b.points_needed
        );
        return badge || null;
    }
};