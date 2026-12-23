const projects=['verl','uni-agent','transferqueue','agent-lightning','rllm','areal','slime','openrlhf','roll','laminar','belayer'];
const chapters=['memory','hardware','parallel','inference','hybrid','async','sandbox','objectives','mismatch','observability','recovery','capstone'];
module.exports = {
  learn: [
    {type:'link',label:'入门六关',href:'/journey/'},
    {type:'link',label:'RL Infra 知识地图',href:'/map/'},
    {type:'link',label:'系统实战',href:'/systems/'},
    {type:'link',label:'视频与教材',href:'/library/'},
    {type:'link',label:'术语词典',href:'/glossary/'},
    'start/intro',
    {type:'link',label:'工程进阶路线',href:'/infra/'},
    {type:'category',label:'工程进阶',items:chapters.map(slug=>'advanced/'+slug)},
    {type:'category',label:'框架源码实践',items:projects.map(slug=>'frameworks/'+slug+'/intro')},
    'labs/verl-reissue','changes/history',
  ]
};
