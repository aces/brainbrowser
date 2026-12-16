(function() {
  "use strict";

  // The same landmark at X=1, Y=2, Z=3 has world coordinates (8, 26, 42)
  // for every storage order. Three-axis cycles distinguish a permutation
  // from its inverse.
  function testOrder(order, i, j, k) {
    QUnit.test("worldToVoxel with " + order.join(", "), function(assert) {
      var header = {
        order: order,
        xspace: { space_length: 5, start: 10, step: -2 },
        yspace: { space_length: 6, start: 20, step: 3 },
        zspace: { space_length: 7, start: 30, step: 4 }
      };
      var data = new Uint8Array(5 * 6 * 7);
      var offset = (i * header[order[1]].space_length + j) * header[order[2]].space_length + k;
      data[offset] = 91;

      BrainBrowser.VolumeViewer.volume_loaders.minc({
        header_source: JSON.stringify(header),
        raw_data_source: data.buffer
      }, function(volume) {
        assert.deepEqual(volume.worldToVoxel(8, 26, 42), { i: i, j: j, k: k });
        volume.setWorldCoords(8, 26, 42);
        assert.deepEqual(volume.getWorldCoords(), { x: 8, y: 26, z: 42 });
        assert.strictEqual(volume.getIntensityValue(), 91);
      });
    });
  }

  testOrder(["xspace", "yspace", "zspace"], 1, 2, 3);
  testOrder(["xspace", "zspace", "yspace"], 1, 3, 2);
  testOrder(["yspace", "xspace", "zspace"], 2, 1, 3);
  testOrder(["yspace", "zspace", "xspace"], 2, 3, 1);
  testOrder(["zspace", "xspace", "yspace"], 3, 1, 2);
  testOrder(["zspace", "yspace", "xspace"], 3, 2, 1);
}());
