import { request } from '@/service/http'

export default {
  /** 公告列表 */
  listSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/announcement/search', data)
  },
}
