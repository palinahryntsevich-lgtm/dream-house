status().then(m=>{if(/^https:\/\//.test(m.feedback||'')){const a=$('#fb');a.href=m.feedback;a.hidden=false}});
