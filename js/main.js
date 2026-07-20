(function(){
  // ===== 状态 =====
  var editMode = false;
  var selectedEl = null;
  var currentImgTarget = null;

  // ===== 入口：URL参数 或 Ctrl+Shift+E =====
  function checkEntry(){
    var p = new URLSearchParams(window.location.search);
    if(p.get('edit')!==null) enterEdit();
  }
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey && e.shiftKey && (e.key==='E'||e.key==='e')){
      e.preventDefault(); toggleEdit();
    }
    if(e.key==='Escape' && editMode){ exitEdit(); }
  });
  window.addEventListener('DOMContentLoaded', checkEntry);

  function toggleEdit(){ editMode ? exitEdit() : enterEdit(); }

  function enterEdit(){
    editMode = true;
    document.body.classList.add('editing');
    document.getElementById('editBar').classList.add('show');
    document.querySelectorAll('[data-edit]').forEach(function(el){
      el.contentEditable = 'true';
    });
  }
  window.enterEdit = enterEdit;

  function exitEdit(){
    editMode = false;
    document.body.classList.remove('editing');
    document.getElementById('editBar').classList.remove('show');
    document.querySelectorAll('[data-edit]').forEach(function(el){
      el.contentEditable = 'false';
    });
    deselectEl();
    // 恢复自适应
    document.getElementById('pg').classList.remove('mob-preview');
    var btns = document.querySelectorAll('.dev-preview button');
    btns.forEach(function(b){b.classList.remove('on')});
    if(btns[0]) btns[0].classList.add('on');
  }
  window.exitEdit = exitEdit;

  // ===== 元素选中 & 工具栏 =====
  document.addEventListener('click',function(e){
    if(!editMode) return;

    // 图片替换
    var imgWrap = e.target.closest('[data-edit-img]');
    if(imgWrap){
      e.preventDefault();
      currentImgTarget = imgWrap;
      document.getElementById('imgUpload').click();
      return;
    }

    // 文字元素选中
    var editEl = e.target.closest('[data-edit]');
    if(editEl){
      selectEl(editEl);
      return;
    }

    // 点空白处取消
    var toolbar = document.getElementById('elToolbar');
    if(!toolbar.contains(e.target)){
      deselectEl();
    }
  });

  function selectEl(el){
    if(selectedEl) selectedEl.classList.remove('el-selected');
    selectedEl = el;
    el.classList.add('el-selected');

    var cs = window.getComputedStyle(el);
    var fs = parseInt(cs.fontSize) || 14;
    var col = rgbToHex(cs.color);
    var fw = parseInt(cs.fontWeight) >= 600;
    var fi = cs.fontStyle === 'italic';
    var ta = cs.textAlign;
    if(ta==='start') ta='left';
    if(ta==='end') ta='right';
    var lh = parseFloat(cs.lineHeight) || 1.75;

    document.getElementById('tbFontSize').value = fs+'px';
    document.getElementById('tbColor').value = col;
    document.getElementById('tbBold').classList.toggle('active',fw);
    document.getElementById('tbItalic').classList.toggle('active',fi);
    document.getElementById('tbLeft').classList.toggle('active',ta==='left');
    document.getElementById('tbCenter').classList.toggle('active',ta==='center');
    document.getElementById('tbRight').classList.toggle('active',ta==='right');
    document.getElementById('tbLineH').value = lh;

    // 定位工具栏（fixed定位，直接用视口坐标）
    var rect = el.getBoundingClientRect();
    var tb = document.getElementById('elToolbar');
    var tbH = 42;
    var top = rect.top - tbH - 8;
    if(top < 56) top = rect.bottom + 6;
    tb.style.top = top + 'px';
    tb.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 500)) + 'px';
    tb.classList.add('show');
  }

  function deselectEl(){
    if(selectedEl) selectedEl.classList.remove('el-selected');
    selectedEl = null;
    document.getElementById('elToolbar').classList.remove('show');
  }
  window.deselectEl = deselectEl;

  // ===== 样式操作 =====
  window.applyStyle = function(prop, val){
    if(!selectedEl) return;
    selectedEl.style[prop] = val;
  };

  window.toggleStyle = function(prop){
    if(!selectedEl) return;
    var cs = window.getComputedStyle(selectedEl);
    if(prop==='fontWeight'){
      var isBold = parseInt(cs.fontWeight) >= 600;
      selectedEl.style.fontWeight = isBold ? 'normal' : 'bold';
      document.getElementById('tbBold').classList.toggle('active',!isBold);
    } else if(prop==='fontStyle'){
      var isItalic = cs.fontStyle === 'italic';
      selectedEl.style.fontStyle = isItalic ? 'normal' : 'italic';
      document.getElementById('tbItalic').classList.toggle('active',!isItalic);
    }
  };

  // ===== 区块操作 =====
  window.moveSec = function(btn, dir){
    var sec = btn.closest('section');
    if(!sec) return;
    if(dir === -1){
      var prev = sec.previousElementSibling;
      if(prev && prev.tagName==='SECTION') sec.parentNode.insertBefore(sec,prev);
    } else {
      var next = sec.nextElementSibling;
      if(next && next.tagName==='SECTION') sec.parentNode.insertBefore(next,sec);
    }
  };

  window.swapGrid = function(btn){
    var sec = btn.closest('section');
    if(!sec) return;
    var grids = sec.querySelectorAll('[class*="-g"]');
    grids.forEach(function(g){
      var children = Array.from(g.children);
      if(children.length >= 2){
        g.insertBefore(children[1], children[0]);
      }
    });
  };

  window.changeSecBg = function(input){
    var sec = input.closest('section');
    if(sec) sec.style.backgroundColor = input.value;
  };

  // ===== 设备预览 =====
  window.setDev = function(mode, btn){
    var p = document.getElementById('pg');
    var btns = document.querySelectorAll('.dev-preview button');
    btns.forEach(function(b){b.classList.remove('on')});
    btn.classList.add('on');
    p.classList.toggle('mob-preview', mode==='m');
  };

  // ===== 图片替换 =====
  document.getElementById('imgUpload').addEventListener('change',function(e){
    if(!e.target.files||!e.target.files[0]||!currentImgTarget) return;
    var reader = new FileReader();
    reader.onload = function(ev){
      var img = currentImgTarget.querySelector('img');
      if(img){
        img.src = ev.target.result;
      } else if(currentImgTarget.classList.contains('hero-bg')){
        currentImgTarget.style.backgroundImage = 'url('+ev.target.result+')';
      } else {
        // qr占位等，直接替换内容
        currentImgTarget.innerHTML = '<img src="'+ev.target.result+'" style="width:80px;height:80px;object-fit:contain;border-radius:4px">';
      }
      currentImgTarget = null;
    };
    reader.readAsDataURL(e.target.files[0]);
    e.target.value = '';
  });

  // ===== 导出 =====
  window.exportPage = function(clean){
    // 临时退出编辑以获取干净状态
    var wasEditing = editMode;
    if(wasEditing) exitEdit();

    var clone = document.documentElement.cloneNode(true);

    if(clean){
      // 纯净版：移除所有编辑系统
      clone.querySelector('.edit-bar') && clone.querySelector('.edit-bar').remove();
      clone.querySelector('.el-toolbar') && clone.querySelector('.el-toolbar').remove();
      clone.getElementById('imgUpload') && clone.getElementById('imgUpload').remove();
      clone.querySelectorAll('.sec-handle').forEach(function(h){h.remove()});
      clone.querySelectorAll('[data-edit]').forEach(function(el){
        el.removeAttribute('data-edit');
        el.removeAttribute('contenteditable');
      });
      clone.querySelectorAll('[data-edit-img]').forEach(function(el){
        el.removeAttribute('data-edit-img');
      });
      clone.querySelectorAll('[data-sec]').forEach(function(el){
        el.removeAttribute('data-sec');
      });
      // 移除编辑相关的CSS
      var styleEl = clone.querySelector('style');
      if(styleEl){
        var css = styleEl.textContent;
        // 移除编辑相关样式块
        css = css.replace(/\/\* ===== 编辑[\s\S]*?\.sec-handle input\[type="color"\]\{[^}]*\}/g,'');
        css = css.replace(/\/\* ===== 浮动[\s\S]*?\.el-toolbar \.tb-close:hover\{[^}]*\}/g,'');
        css = css.replace(/body\.editing[\s\S]*?outline-color:rgba\(79,70,229,\.7\)\}/g,'');
        css = css.replace(/\.el-selected\{[\s\S]*?\}/g,'');
        css = css.replace(/\.mob-preview\{[\s\S]*?\}/g,'');
        css = css.replace(/\.page\.mob-preview\{[\s\S]*?\}/g,'');
        styleEl.textContent = css;
      }
      // 移除script
      var scripts = clone.querySelectorAll('script');
      scripts.forEach(function(s){s.remove()});
    }

    var html = '<!DOCTYPE html>\n' + clone.outerHTML;
    var blob = new Blob([html],{type:'text/html;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = clean ? '职趣云集团_落地页_纯净版.html' : '职趣云集团_落地页_编辑版.html';
    a.click();
    URL.revokeObjectURL(url);

    if(wasEditing) enterEdit();
  };

  // ===== 工具函数 =====
  function rgbToHex(rgb){
    if(!rgb) return '#1c2530';
    if(rgb.startsWith('#')) return rgb.length===7 ? rgb : '#1c2530';
    var m = rgb.match(/\d+/g);
    if(!m||m.length<3) return '#1c2530';
    return '#'+m.slice(0,3).map(function(x){return parseInt(x).toString(16).padStart(2,'0')}).join('');
  }

})();