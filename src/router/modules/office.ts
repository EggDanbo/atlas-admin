import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/office',
    name: 'Office',
    meta: {
      title: '协同办公',
      icon: 'ant-design:notification-outlined',
      permissions: ['OFFICE_ANNOUNCEMENT', 'OFFICE_DOCUMENT'],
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
    ],
  },
]

export default routes
