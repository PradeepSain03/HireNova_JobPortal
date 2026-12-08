import mongoose from "mongoose";

const hasDuplicateValue = async (document, field, value) => {
    if (!value) return false;

    const query = { [field]: value };

    // On updates, don't treat the document's current value as a duplicate.
    if (!document.isNew && document._id) {
        query._id = { $ne: document._id };
    }

    const existing = await AreaOfInterest.findOne(query).select("_id").lean();
    return Boolean(existing);
};

const areaOfInterestSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            validate: {
                validator: async function (value) {
                    return !(await hasDuplicateValue(this, "name", value));
                },
                message: "An area of interest with this name already exists.",
            },
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            validate: {
                validator: async function (value) {
                    return !(await hasDuplicateValue(this, "slug", value));
                },
                message: "An area of interest with this slug already exists.",
            },
        },
        isActive: {
            type: Boolean,
            required: true,
            default: true,
        },
    },
    { timestamps: true },
);

export const AreaOfInterest = mongoose.model(
    "AreaOfInterest",
    areaOfInterestSchema,
    "areasOfInterest",
);
