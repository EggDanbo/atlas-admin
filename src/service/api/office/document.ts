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
  /** 用车申请列表 */
  vehicleSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/vehicle/search', data)
  },
  /** 会议室预定列表 */
  meetingSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/meeting/search', data)
  },
  /** 办公用品领用列表 */
  suppliesSearch: (data: Service.SearchCondition) => {
    return request.Post<Service.ResultPage<Recordable>>('office/supplies/search', data)
  },
}
