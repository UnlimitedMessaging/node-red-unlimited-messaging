'use strict';

/**
 * Holds the API token (a Node-RED credential, never exported with the flow)
 * and the API base URL. Shared by every Unlimited Messaging node.
 */
module.exports = function (RED) {
  function UnlimitedMessagingConfigNode(config) {
    RED.nodes.createNode(this, config);
    this.name = config.name;
    this.baseUrl = (config.baseUrl || 'https://api.unlimitedmessaging.app').replace(/\/+$/, '');
  }

  RED.nodes.registerType('unlimited-messaging-config', UnlimitedMessagingConfigNode, {
    credentials: {
      apiToken: { type: 'password' },
    },
  });
};
