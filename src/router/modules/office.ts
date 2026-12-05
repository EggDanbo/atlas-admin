import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/office',
    name: 'Office',
    meta: {
      title: '协同办公',
      icon: 'ant-design:notification-outlined',
      permissions: ['OFFICE_ANNOUNCEMENT', 'OFFICE_DOCUMENT', 'OFFICE_ADMIN', 'OFFICE_COLLAB'],
      alwaysShow: true,
      sort: 15,
    },
    children: [
      {
        path: 'announcement',
        name: 'OfficeAnnouncement',
        meta: {
          title: '公告通知',
          permissions: ['OFFICE_ANNOUNCEMENT'],
          keepAlive: true,
        },
        component: () => import('@/views/office/announcement/index.vue'),
      },
      {
        path: 'dispatch',
        name: 'OfficeDispatch',
        meta: {
          title: '发文管理',
          permissions: ['OFFICE_DOCUMENT'],
          keepAlive: true,
        },
        component: () => import('@/views/office/dispatch/index.vue'),
      },
      {
        path: 'receive',
        name: 'OfficeReceive',
        meta: {
          title: '收文管理',
          permissions: ['OFFICE_DOCUMENT'],
          keepAlive: true,
        },
        component: () => import('@/views/office/receive/index.vue'),
      },
      {
        path: 'vehicle',
        name: 'OfficeVehicle',
        meta: {
          title: '用车申请',
          permissions: ['OFFICE_ADMIN'],
          keepAlive: true,
        },
        component: () => import('@/views/office/vehicle/index.vue'),
      },
      {
        path: 'meeting',
        name: 'OfficeMeeting',
        meta: {
          title: '会议室预定',
          permissions: ['OFFICE_ADMIN'],
          keepAlive: true,
        },
        component: () => import('@/views/office/meeting/index.vue'),
      },
      {
        path: 'supplies',
        name: 'OfficeSupplies',
        meta: {
          title: '办公用品领用',
          permissions: ['OFFICE_ADMIN'],
          keepAlive: true,
        },
        component: () => import('@/views/office/supplies/index.vue'),
      },
      {
        path: 'schedule',
        name: 'OfficeSchedule',
        meta: {
          title: '日程安排',
          permissions: ['OFFICE_COLLAB'],
          keepAlive: true,
        },
        component: () => import('@/views/office/schedule/index.vue'),
      },
      {
        path: 'task',
        name: 'OfficeTask',
        meta: {
          title: '任务分派',
          permissions: ['OFFICE_COLLAB'],
          keepAlive: true,
        },
        component: () => import('@/views/office/task/index.vue'),
      },
    ],
  },
]

export default routes
