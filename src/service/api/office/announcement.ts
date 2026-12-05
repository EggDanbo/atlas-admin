import { request } from '@/service/http'

export default {
  /** 公告列表 */
  listSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/announcement/search', data)
  },
  /** 公告阅读明细：已读 / 未读名单 */
  readers: (data: Recordable) => {
    return request.Post<Recordable>('office/announcement/readers', data)
  },
}
