// Run the compiled Nest app in Node's native realm. Driver metadata uses
// native Map identity, which can differ inside the Jest sandbox.
const {TestEnvironment} = require('jest-environment-node')
module.exports = class extends TestEnvironment {
  async setup() {
    await super.setup()
    this.global.createDemo = require('../dist/bootstrap').createDemo
    this.global.seedDemo = require('../dist/seed').seedDemo
  }
}
