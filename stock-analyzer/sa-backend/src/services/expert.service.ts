import { WorkModel } from '../schemas/work.schema';
import { UserModel } from '../schemas/user.schema';
import { WorkStatusDto, Work, User, Role } from '../types';

export class ExpertService {
  async getWorkStatus(email: string): Promise<Work> {
    const work = await WorkModel.findOne({ email });
    if (!work) {
      throw new Error('Work status not found');
    }
    return work;
  }

  async updateWorkStatus(email: string, dto: WorkStatusDto): Promise<Work> {
    const work = await WorkModel.findOneAndUpdate(
      { email },
      { workStatus: dto.workStatus, updatedAt: new Date() },
      { new: true, upsert: true }
    ) as Work;
    return work;
  }

  async getAllWorkStatus(): Promise<Array<{ user: User; workStatus: string }>> {
    const works = await WorkModel.find();
    const result = [];
    
    for (const work of works) {
      const user = await UserModel.findOne({ email: work.email, role: Role.EXPERT });
      if (user) {
        result.push({
          user: user as User,
          workStatus: work.workStatus
        });
      }
    }
    
    return result;
  }

}
