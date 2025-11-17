// child_a/vue.config.js
module.exports = {
  devServer: {
    port: 5001,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
  configureWebpack: {
    output: {
      library: 'child_a',
      libraryTarget: 'umd',
    },
  },
}
