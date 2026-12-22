// SPDX-License-Identifier: AGPL-3.0-or-later
// Run with: node test/volume-mixed-time-test.js
"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");
var vm = require("vm");

var listeners = {};
var browser = { events: { addEventModel: function() {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname,
  "../src/brainbrowser/volume-viewer.js"), "utf8"), {
  BrainBrowser: browser,
  console: { log: function() {} },
  document: { addEventListener: function(type, callback) {
    listeners[type] = callback;
  } }
});

browser.VolumeViewer.start({}, function(viewer) {
  var dynamic = { header: { time: { space_length: 3 } }, current_time: 0 };
  var still = { header: {}, current_time: 0 };
  var shorter = { header: { time: { space_length: 2 } }, current_time: 0 };
  var noTime = { header: {} };
  var redraws = 0;
  viewer.active_panel = { volume: dynamic };
  viewer.volumes = [dynamic, still, shorter, noTime];
  viewer.synced = true;
  viewer.redrawVolumes = function() { redraws++; };

  function press(backwards) {
    var prevented = false;
    listeners.keydown({ which: 32, shiftKey: backwards,
      preventDefault: function() { prevented = true; } });
    assert.strictEqual(prevented, true);
  }

  function frames(active, other, count) {
    assert.strictEqual(dynamic.current_time, active);
    assert.strictEqual(shorter.current_time, other);
    assert.strictEqual(still.current_time, 0, "static layer unchanged");
    assert.strictEqual(Object.prototype.hasOwnProperty.call(noTime, "current_time"), false);
    assert.strictEqual(redraws, count);
  }

  press(false); frames(1, 1, 1);
  press(false); frames(2, 1, 2);
  press(false); frames(2, 1, 3);
  press(true); frames(1, 1, 4);
  press(true); frames(0, 0, 5);
  press(true); frames(0, 0, 6);
  viewer.synced = false;
  press(false); frames(1, 0, 7);
  viewer.synced = true;
  viewer.active_panel = { volume: still };
  press(false); frames(1, 0, 7);
});
console.log("PASS: mixed static/dynamic layers, shorter time series, boundaries and unsynced playback");
