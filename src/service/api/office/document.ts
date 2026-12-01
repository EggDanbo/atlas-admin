import { request } from '@/service/http'

export default {
  /** 发文列表 */
  dispatchSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/dispatch/search', data)
  },
  /** 收文列表 */
  receiveSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/receive/search', data)
  },
}
