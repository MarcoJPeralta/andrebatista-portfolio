/* Project details box: hero image picker and the sortable gallery. */
jQuery(function ($) {
  function thumb(a, size) {
    var s = a.sizes && (a.sizes[size] || a.sizes.thumbnail);
    return (s || a).url;
  }

  $('[data-andre-hero]').each(function () {
    var box = $(this),
      input = box.find('input'),
      preview = box.find('.andre-hero__preview'),
      clear = box.find('[data-andre-hero-clear]');
    box.find('[data-andre-hero-pick]').on('click', function () {
      var frame = wp.media({ title: 'Choose the hero image', multiple: false, library: { type: 'image' } });
      frame.on('select', function () {
        var a = frame.state().get('selection').first().toJSON();
        input.val(a.id);
        preview.html('<img src="' + thumb(a, 'medium') + '" alt="">');
        clear.prop('hidden', false);
      });
      frame.open();
    });
    clear.on('click', function () {
      input.val('');
      preview.empty();
      clear.prop('hidden', true);
    });
  });

  $('[data-andre-gallery]').each(function () {
    var box = $(this),
      input = box.find('input'),
      list = box.find('.andre-gallery__list');

    function sync() {
      input.val(list.children().map(function () { return $(this).data('id'); }).get().join(','));
    }

    list.sortable({ update: sync, tolerance: 'pointer' });
    list.on('click', 'button', function () {
      $(this).closest('li').remove();
      sync();
    });

    box.find('[data-andre-gallery-add]').on('click', function () {
      var frame = wp.media({ title: 'Add images to the gallery', multiple: 'add', library: { type: 'image' } });
      frame.on('select', function () {
        frame.state().get('selection').each(function (m) {
          var a = m.toJSON();
          if (list.find('[data-id="' + a.id + '"]').length) return;
          list.append('<li data-id="' + a.id + '"><img src="' + thumb(a, 'thumbnail') + '" alt=""><button type="button" aria-label="Remove image">×</button></li>');
        });
        sync();
      });
      frame.open();
    });
  });
});
