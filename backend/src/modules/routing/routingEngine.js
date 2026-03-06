/**
 * Dual-Path Routing Engine
 * Decides whether an issue follows ADMIN_PATH or DIRECT_PATH based on business rules.
 */

const ROUTE_TYPES = {
    ADMIN_PATH: 'ADMIN_PATH',
    DIRECT_PATH: 'DIRECT_PATH',
};

// SLA hours by budget level
const SLA_BY_BUDGET = {
    high: 72,
    medium: 48,
    low: 24,
};

// Categories that typically require admin review (infrastructure, high-cost)
const HIGH_RISK_CATEGORIES = ['electricity', 'roads', 'water', 'drainage'];

// Priority that forces admin review
const CRITICAL_PRIORITY = 'high';

// Infrastructure + estimated cost threshold (currency units) - above this requires admin
// Override via env: INFRASTRUCTURE_COST_THRESHOLD=10000
const INFRASTRUCTURE_COST_THRESHOLD = Number(process.env.INFRASTRUCTURE_COST_THRESHOLD) || 10000;

// High-risk zones: areas requiring admin review (bounding boxes: minLat, maxLat, minLng, maxLng)
// Override via env: HIGH_RISK_ZONES='[{"minLat":12.9,"maxLat":13.1,"minLng":77.5,"maxLng":77.7}]'
// Empty array disables zone-based routing.
const DEFAULT_HIGH_RISK_ZONES = [
    { minLat: 12.9, maxLat: 13.1, minLng: 77.5, maxLng: 77.7 },
    { minLat: 12.95, maxLat: 13.05, minLng: 77.55, maxLng: 77.65 },
];
let HIGH_RISK_ZONES = DEFAULT_HIGH_RISK_ZONES;
try {
    if (process.env.HIGH_RISK_ZONES) {
        const parsed = JSON.parse(process.env.HIGH_RISK_ZONES);
        HIGH_RISK_ZONES = Array.isArray(parsed) ? parsed : DEFAULT_HIGH_RISK_ZONES;
    }
} catch (_) {
    // Invalid JSON – keep defaults
}

/**
 * Check if coordinates fall within any high-risk zone
 * @param {number} lat
 * @param {number} lng
 * @returns {boolean}
 */
function isInHighRiskZone(lat, lng) {
    if (lat == null || lng == null || typeof lat !== 'number' || typeof lng !== 'number') return false;
    return HIGH_RISK_ZONES.some(
        (z) => lat >= z.minLat && lat <= z.maxLat && lng >= z.minLng && lng <= z.maxLng
    );
}

/**
 * @param {Object} payload - { budget, priority, category, location, estimatedCost }
 * @param {Object} payload.location - { coordinates: { lat, lng } }
 * @returns {{ routeType: string, routeReason: string, slaHours: number }}
 */
function routeIssue(payload) {
    const budget = (payload.budget || 'medium').toLowerCase();
    const priority = (payload.priority || 'medium').toLowerCase();
    const category = (payload.category || '').toLowerCase();
    const estimatedCost = payload.estimatedCost != null ? Number(payload.estimatedCost) : null;
    const coords = payload.location?.coordinates;
    const lat = coords?.lat;
    const lng = coords?.lng;

    const reasons = [];

    // Rule 1: High budget → Admin path
    if (budget === 'high') {
        reasons.push('High budget requires admin approval');
        return {
            routeType: ROUTE_TYPES.ADMIN_PATH,
            routeReason: reasons.join('; '),
            slaHours: SLA_BY_BUDGET.high,
        };
    }

    // Rule 2: Critical priority → Admin path
    if (priority === CRITICAL_PRIORITY) {
        reasons.push('Critical priority requires admin review');
        return {
            routeType: ROUTE_TYPES.ADMIN_PATH,
            routeReason: reasons.join('; '),
            slaHours: SLA_BY_BUDGET[budget] || SLA_BY_BUDGET.medium,
        };
    }

    // Rule 3: Location in high-risk zone → Admin path
    if (isInHighRiskZone(lat, lng)) {
        reasons.push('Location in high-risk zone requires admin review');
        return {
            routeType: ROUTE_TYPES.ADMIN_PATH,
            routeReason: reasons.join('; '),
            slaHours: SLA_BY_BUDGET[budget] || SLA_BY_BUDGET.medium,
        };
    }

    // Rule 4: Infrastructure category + estimated cost above threshold → Admin path
    if (
        HIGH_RISK_CATEGORIES.includes(category) &&
        estimatedCost != null &&
        !isNaN(estimatedCost) &&
        estimatedCost > INFRASTRUCTURE_COST_THRESHOLD
    ) {
        reasons.push(`Infrastructure category with estimated cost > ${INFRASTRUCTURE_COST_THRESHOLD} requires admin approval`);
        return {
            routeType: ROUTE_TYPES.ADMIN_PATH,
            routeReason: reasons.join('; '),
            slaHours: SLA_BY_BUDGET[budget] || SLA_BY_BUDGET.medium,
        };
    }

    // Default: Direct path
    return {
        routeType: ROUTE_TYPES.DIRECT_PATH,
        routeReason: 'Direct authority path - no admin approval required',
        slaHours: SLA_BY_BUDGET[budget] || SLA_BY_BUDGET.medium,
    };
}

module.exports = {
    ROUTE_TYPES,
    routeIssue,
    SLA_BY_BUDGET,
    isInHighRiskZone,
    INFRASTRUCTURE_COST_THRESHOLD,
    HIGH_RISK_ZONES,
};
