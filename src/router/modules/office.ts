import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/office',
    name: 'Office',
    meta: {
      title: '协同办公',
      icon: 'ant-design:notification-outlined',
      permissions: ['OFFICE_ANNOUNCEMENT'],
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
    ],
  },
]

export default routes
