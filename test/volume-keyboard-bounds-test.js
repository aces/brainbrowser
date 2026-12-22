// SPDX-License-Identifier: AGPL-3.0-or-later
// Run with: node test/volume-keyboard-bounds-test.js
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
  var lengths = { xspace: 5, yspace: 6, zspace: 1 };
  var volume = { position: {}, display: [] };
  var redraws = 0;
  var synced = 0;
  var panel = { volume: volume };
  viewer.active_panel = panel;
  viewer.volumes = [volume];
  viewer.synced = true;
  viewer.syncPosition = function(p, v, axis) {
    assert.strictEqual(p, panel);
    assert.strictEqual(v, volume);
    assert.strictEqual(axis, panel.axis);
    synced++;
  };
  volume.display = [panel, { updateSlice: function() { redraws++; } }];

  function press(key) {
    var prevented = false;
    listeners.keydown({ which: key, preventDefault: function() { prevented = true; } });
    assert.strictEqual(prevented, true);
    assert.strictEqual(panel.updated, true);
  }

  // Display indices, not world or file-order coordinates.
  [["zspace", "xspace", "yspace"], ["xspace", "yspace", "zspace"],
    ["yspace", "xspace", "zspace"]].forEach(function(axes) {
    var width = axes[1], height = axes[2];
    panel.axis = axes[0];
    panel.slice = {
      width_space: { name: width, space_length: lengths[width] },
      height_space: { name: height, space_length: lengths[height] }
    };
    volume.position[width] = lengths[width] - 1;
    volume.position[height] = lengths[height] - 1;
    press(39); press(38); press(39); press(38);
    assert.deepStrictEqual([volume.position[width], volume.position[height]],
      [lengths[width] - 1, lengths[height] - 1], axes[0] + " upper edge");
    press(37); press(40);
    assert.deepStrictEqual([volume.position[width], volume.position[height]],
      [Math.max(0, lengths[width] - 2), Math.max(0, lengths[height] - 2)],
      axes[0] + " in-range movement");
    volume.position[width] = 0;
    volume.position[height] = 0;
    press(37); press(40); press(37); press(40);
    assert.deepStrictEqual([volume.position[width], volume.position[height]],
      [0, 0], axes[0] + " lower edge");
  });
  assert.strictEqual(redraws, 30);
  assert.strictEqual(synced, 30);
});
console.log("PASS: arrow bounds, singleton dimension, three display orientations and redraw/sync");
