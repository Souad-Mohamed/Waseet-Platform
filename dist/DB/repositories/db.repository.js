"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DbRepository = void 0;
class DbRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    async create(data) {
        return this.model.create(data);
    }
    findOne(filter, select, options) {
        return this.model.findOne(filter, select, options);
    }
    async paginate({ filter, query, select, options, }) {
        let { page, limit } = query;
        if (page < 0)
            page = 1;
        page = page * 1 || 1;
        const skip = (page - 1) * limit;
        const finalOptions = { ...options, skip, limit };
        const count = await this.model.countDocuments({
            deletedAt: { $exists: false },
        });
        const numOfPages = Math.ceil(count / limit);
        const docs = await this.model.find(filter, select, finalOptions);
        return { docs, currentpage: page, countDocuments: count, numOfPages };
    }
    find(filter, select, options) {
        return this.model.find(filter, select, options);
    }
    async updateOne(filter, update) {
        return this.model.updateOne(filter, update);
    }
    async deleteOne(filter) {
        return await this.model.deleteOne(filter);
    }
    async deleteMany(filter) {
        return await this.model.deleteMany(filter);
    }
    async findOneAndUpdate(filter, update, options = { new: true }) {
        return await this.model.findOneAndUpdate(filter, update, options);
    }
    async findOneAndDelete(filter, options = { new: true }) {
        return await this.model.findOneAndDelete(filter, options);
    }
    async updateMany(filter, update) {
        return this.model.updateMany(filter, update);
    }
    async findByIdAndUpdate(filter, update, options = { new: true }) {
        return this.model.findByIdAndUpdate(filter, update, options);
    }
    findById(filter) {
        return this.model.findById(filter);
    }
    aggregate(pipeline) {
        return this.model.aggregate(pipeline);
    }
    countDocuments(filter) {
        return this.model.countDocuments(filter);
    }
}
exports.DbRepository = DbRepository;
