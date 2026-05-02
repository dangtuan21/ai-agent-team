import { WorkModel } from '../schemas/work.schema';
import { PriceRateModel } from '../schemas/price-rate.schema';
import { UserModel } from '../schemas/user.schema';
import { WorkStatusDto, PriceRatesDto, Work, PriceRate, User, Role } from '../types';

export class ExpertService {
  async getWorkStatus(email: string): Promise<Work> {
    const work = await WorkModel.findOne({ userEmail: email });
    if (!work) {
      throw new Error('Work status not found');
    }
    return work;
  }

  async updateWorkStatus(email: string, dto: WorkStatusDto): Promise<Work> {
    const work = await WorkModel.findOneAndUpdate(
      { userEmail: email },
      { workStatus: dto.workStatus, updatedAt: new Date() },
      { new: true, upsert: true }
    ) as Work;
    return work;
  }

  async getAllWorkStatus(): Promise<Array<{ user: User; workStatus: string }>> {
    const works = await WorkModel.find();
    const result = [];
    
    for (const work of works) {
      const user = await UserModel.findOne({ email: work.userEmail, role: Role.EXPERT });
      if (user) {
        result.push({
          user: user as User,
          workStatus: work.workStatus
        });
      }
    }
    
    return result;
  }

  async getPriceRates(email: string): Promise<PriceRate> {
    const priceRate = await PriceRateModel.findOne({ userEmail: email });
    if (!priceRate) {
      throw new Error('Price rates not found');
    }
    return priceRate;
  }

  async updatePriceRates(email: string, dto: PriceRatesDto): Promise<PriceRate> {
    const priceRate = await PriceRateModel.findOneAndUpdate(
      { userEmail: email },
      { pricingModes: dto.pricingModes },
      { new: true, upsert: true }
    ) as PriceRate;
    return priceRate;
  }

  async getAllExperts(): Promise<User[]> {
    return await UserModel.find({ role: Role.EXPERT });
  }
}
