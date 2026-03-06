const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 }
});

const Counter = mongoose.model('Counter', counterSchema);

const issueSchema = new mongoose.Schema(
    {
        issueId: {
            type: String,
            unique: true,
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: [
                'electricity',
                'water',
                'roads',
                'sanitation',
                'parks',
                'streetlights',
                'drainage',
                'traffic',
                'environment',
                'animal control',
                'other',
            ],
        },
        location: {
            address: {
                type: String,
                required: [true, 'Location address is required'],
                trim: true,
            },
            coordinates: {
                lat: Number,
                lng: Number,
            },
        },
        status: {
            type: String,
            enum: ['pending', 'assigned', 'verified', 'pending_approval', 'in-progress', 'under_review', 'resolved', 'rejected', 'escalated'],
            default: 'pending',
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium',
        },
        budget: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium',
        },
        estimatedCost: {
            type: Number,
            default: null,
        },
        approvalStatus: {
            type: String,
            enum: ['none', 'pending', 'approved', 'rejected', 'not_required'],
            default: 'none',
        },
        routeType: {
            type: String,
            enum: ['ADMIN_PATH', 'DIRECT_PATH'],
            default: 'DIRECT_PATH',
        },
        routeReason: { type: String },
        requestedApprovalAt: { type: Date },
        approvedAt: { type: Date },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        rejectedAt: { type: Date },
        rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        rejectionReason: { type: String },

        images: [
            {
                type: String, // Cloudinary URL
            },
        ],
        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        resolvedAt: { type: Date },
        assignedAt: { type: Date },
        reviewDeadline: { type: Date },
        escalatedAt: { type: Date },
        escalationReason: { type: String },
        resolutionProof: [{ type: String }],
        estimatedResolutionDays: { type: Number, default: null },
        actionTakenNotes: { type: String, default: null },
        isHighPriority: { type: Boolean, default: false },
        redAlertAt: { type: Date, default: null },
        redAlertBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        strictDeadline: { type: Date, default: null },
        disciplinaryWarnings: [{
            note: { type: String },
            warnedAt: { type: Date, default: Date.now },
            warnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        }],
        firstResponseAt: { type: Date },
        slaResponseHours: { type: Number, default: 72 },
        statusHistory: [{
            status: { type: String },
            changedAt: { type: Date, default: Date.now },
            changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            note: { type: String },
        }],
        requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        // Budget estimate workflow (department analyzes → estimates → high budget needs admin approval)
        estimatedBudgetAmount: { type: Number, default: null }, // in rupees
        departmentEstimatedAt: { type: Date },
        departmentEstimatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        adminConditions: { type: String }, // internal - budget/timeline conditions from admin
        adminApprovalTimelineMonths: { type: Number, default: null }, // internal - required timeline from admin
        adminBudgetAvailableAfter: { type: Date }, // internal - e.g. "budget allocated after this date"
        resolutionTimelineMessage: { type: String }, // user-facing e.g. "approximately 3 months"
        citizenUpdateMessage: { type: String }, // department-set message for citizen (e.g. "This issue will take time to resolve.")
        expectedResolutionDate: { type: Date }, // department-set expected completion date for citizen
        upvotes: {
            type: Number,
            default: 0,
        },
        upvotedBy: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        }],
    },
    {
        timestamps: true,
    }
);

// Auto-increment issueId before saving
issueSchema.pre('save', async function (next) {
    if (this.isNew) {
        try {
            const counter = await Counter.findByIdAndUpdate(
                { _id: 'issueId' },
                { $inc: { seq: 1 } },
                { new: true, upsert: true }
            );
            this.issueId = `ISS-${String(counter.seq).padStart(4, '0')}`;
            next();
        } catch (error) {
            next(error);
        }
    } else {
        next();
    }
});

// Index for better query performance
issueSchema.index({ category: 1, status: 1 });
issueSchema.index({ createdAt: -1 });
issueSchema.index({ reportedBy: 1 });
issueSchema.index({ issueId: 1 });
issueSchema.index({ approvalStatus: 1, status: 1 });
issueSchema.index({ routeType: 1 });

module.exports = mongoose.model('Issue', issueSchema);
