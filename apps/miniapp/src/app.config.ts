export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/catalog/index',
    'pages/orders/index',
    'pages/profile/index',
    'pages/distribution/index',
    'pages/product-detail/index',
    'pages/cart/index',
    'pages/checkout/index',
    'pages/addresses/index',
    'pages/address-edit/index',
    'pages/after-sales/index',
    'pages/after-sale-apply/index',
    'pages/order-detail/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    backgroundColor: '#f5f6f8',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '海朵好物',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#7b8290',
    selectedColor: '#1677ff',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页',
        iconPath: 'assets/tabbar/home.png',
        selectedIconPath: 'assets/tabbar/home-active.png'
      },
      {
        pagePath: 'pages/catalog/index',
        text: '商城',
        iconPath: 'assets/tabbar/catalog.png',
        selectedIconPath: 'assets/tabbar/catalog-active.png'
      },
      {
        pagePath: 'pages/orders/index',
        text: '订单',
        iconPath: 'assets/tabbar/orders.png',
        selectedIconPath: 'assets/tabbar/orders-active.png'
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的',
        iconPath: 'assets/tabbar/profile.png',
        selectedIconPath: 'assets/tabbar/profile-active.png'
      }
    ]
  }
})
