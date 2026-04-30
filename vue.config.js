const path = require('path');
const webpack = require('webpack');

module.exports = {
  lintOnSave: false,
  devServer: {
    port: 5001,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
  configureWebpack: {
    output: {
      library: 'child_a',
      libraryTarget: 'umd',
      chunkLoadingGlobal: 'webpackJsonp_child_a',
      globalObject: 'window',
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      }
    },
    plugins: [
      new webpack.DefinePlugin({
        'process.env': {
          NODE_ENV: JSON.stringify(process.env.NODE_ENV || 'development')
        }
      })
    ]
  },
  chainWebpack: config => {
    config.module
      .rule('vue')
      .use('vue-loader')
      .tap(options => {
        options.compilerOptions = {
          ...options.compilerOptions,
          preserveWhitespace: true
        };
        return options;
      });
  }
};