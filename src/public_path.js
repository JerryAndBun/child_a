/* eslint-disable camelcase */
// webpack会在编译时注入__webpack_public_path__变量
// 我们只需要在乾坤环境中设置它的值

// 确保乾坤环境变量存在
if (typeof window.__POWERED_BY_QIANKUN__ === 'undefined') {
  window.__POWERED_BY_QIANKUN__ = true;
}

if (window.__POWERED_BY_QIANKUN__) {
  try {
    // 设置webpack public path为乾坤注入的路径
    if (window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__) {
      // eslint-disable-next-line no-global-assign
      __webpack_public_path__ = window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__;
      console.log('乾坤环境已设置，public_path:', __webpack_public_path__);
    } else {
      console.warn('乾坤环境已设置，但__INJECTED_PUBLIC_PATH_BY_QIANKUN__不存在');
    }
  } catch (error) {
    console.error('设置public_path时出错:', error);
  }
}
