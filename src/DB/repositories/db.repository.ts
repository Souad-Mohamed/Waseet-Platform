import {
  DeleteResult,
  HydratedDocument,
  Model,
  PipelineStage,
  ProjectionType,
  QueryOptions,
  RootFilterQuery,
  UpdateQuery,
  UpdateWriteOpResult,
} from "mongoose";
import { Types } from "mongoose";

export abstract class DbRepository<TDocument> {
  constructor(protected readonly model: Model<TDocument>) {}

  async create(data: Partial<TDocument>): Promise<HydratedDocument<TDocument>> {
    return this.model.create(data);
  }
  findOne(
    filter: RootFilterQuery<TDocument>,
    select?: ProjectionType<TDocument>,
    options?: QueryOptions<TDocument>,
  ) {
    return this.model.findOne(filter, select, options);
  }

  async paginate({
    filter,
    query,
    select,
    options,
  }: {
    filter: RootFilterQuery<TDocument>;
    query: { page: number; limit: number };
    select?: ProjectionType<TDocument>;
    options?: QueryOptions<TDocument>;
  }) {
    let { page, limit } = query as unknown as { page: number; limit: number };
    if (page < 0) page = 1;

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
  // async find(filter: RootFilterQuery<TDocument>, select?: ProjectionType<TDocument>, options?: QueryOptions<TDocument>): Promise<HydratedDocument<TDocument>[]> {
  //     return this.model.find(filter, select, options)
  // }

  find(
    filter: RootFilterQuery<TDocument>,
    select?: ProjectionType<TDocument>,
    options?: QueryOptions<TDocument>,
  ) {
    return this.model.find(filter, select, options);
  }

  async updateOne(
    filter: RootFilterQuery<TDocument>,
    update: UpdateQuery<TDocument>,
  ): Promise<UpdateWriteOpResult> {
    return this.model.updateOne(filter, update);
  }
  async deleteOne(filter: RootFilterQuery<TDocument>): Promise<DeleteResult> {
    return await this.model.deleteOne(filter);
  }
  async deleteMany(filter: RootFilterQuery<TDocument>): Promise<DeleteResult> {
    return await this.model.deleteMany(filter);
  }
  async findOneAndUpdate(
    filter: RootFilterQuery<TDocument>,
    update: UpdateQuery<TDocument>,
    options: QueryOptions<TDocument> = { new: true },
  ): Promise<HydratedDocument<TDocument> | null> {
    return await this.model.findOneAndUpdate(filter, update, options);
  }

  async findOneAndDelete(
    filter: RootFilterQuery<TDocument>,
    options: QueryOptions<TDocument> = { new: true },
  ): Promise<HydratedDocument<TDocument> | null> {
    return await this.model.findOneAndDelete(filter, options);
  }
  async updateMany(
    filter: RootFilterQuery<TDocument>,
    update: UpdateQuery<TDocument>,
  ): Promise<UpdateWriteOpResult> {
    return this.model.updateMany(filter, update);
  }

  async findByIdAndUpdate(
    filter: RootFilterQuery<TDocument>,
    update: UpdateQuery<TDocument>,
    options: QueryOptions<TDocument> = { new: true },
  ): Promise<HydratedDocument<TDocument> | null> {
    return this.model.findByIdAndUpdate(filter, update, options);
  }

  findById(filter: RootFilterQuery<TDocument>) {
    return this.model.findById(filter);
  }

  aggregate(pipeline: PipelineStage[]) {
    return this.model.aggregate(pipeline);
  }
  countDocuments(filter: RootFilterQuery<TDocument>): Promise<number> {
    return this.model.countDocuments(filter);
  }
}
