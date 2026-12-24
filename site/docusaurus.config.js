const {themes}=require('prism-react-renderer');
const repo='https://github.com/njuyaolinxia-design/AgenticRL';
module.exports = {
  title:'Agentic RL',
  tagline:'从零学强化学习，沿着知识地图走进智能体训练与系统可靠性。',
  url:'https://njuyaolinxia-design.github.io',
  baseUrl:'/AgenticRL/',
  trailingSlash:true,
  organizationName:'njuyaolinxia-design',projectName:'AgenticRL',
  favicon:'img/mark.svg',
  onBrokenLinks:'throw',onBrokenAnchors:'throw',
  markdown:{hooks:{onBrokenMarkdownLinks:'throw',onBrokenMarkdownImages:'throw'}},
  i18n:{defaultLocale:'zh-Hans',locales:['zh-Hans']},
  plugins:[function labSources(){
    return {name:'lab-sources',configureWebpack(){
      return {module:{rules:[{test:/system\d+\.py$/,type:'asset/source'}]}};
    }};
  }],
  presets:[['classic',{
    docs:{sidebarPath:'./sidebars.js',editUrl:repo+'/edit/main/site/',showLastUpdateTime:false},
    blog:{
      blogTitle:'技术博客',blogDescription:'用可复现的小实验理解智能体训练。',showReadingTime:false,
      blogSidebarTitle:'最新文章',feedOptions:{title:'Agentic RL 实验笔记',description:'智能体训练与可靠性研究',type:['rss','atom'],copyright:'Agentic RL 实验笔记'},
      onInlineTags:'ignore',onUntruncatedBlogPosts:'throw'
    },
    theme:{customCss:'./src/css/custom.css'},
    sitemap:{changefreq:'weekly'}
  }]],
  themeConfig:{
    colorMode:{defaultMode:'light',respectPrefersColorScheme:false},
    navbar:{title:'Agentic RL',logo:{alt:'',src:'img/mark.svg'},items:[]},
    footer:{links:[{label:'智能师父',to:'/tutor/'},{label:'师徒同行 · 八境来信',to:'/story/'},{label:'修炼者成长',to:'/growth/'},{label:'修炼手记',to:'/progress/'},{label:'山河问道 · 八境地图',to:'/world/'},{label:'宗门任务',to:'/missions/'},{label:'verl 综合实战',to:'/projects/verl/'},{label:'工程师路线',to:'/engineer/'},{label:'独立挑战',to:'/challenge/'},{label:'新手指南',to:'/?guide=1'},{label:'零基础预备课',to:'/foundations/'},{label:'工程进阶',to:'/infra/'},{label:'可靠性实验',to:'/docs/labs/verl-reissue/'},{label:'视频与教材',to:'/library/'},{label:'术语词典',to:'/glossary/'},{label:'更新记录',to:'/docs/changes/history/'},{label:'文章订阅',href:'https://njuyaolinxia-design.github.io/AgenticRL/blog/rss.xml',target:'_blank'},{label:'提交反馈',href:repo+'/issues'},{label:'GitHub',href:repo}],
      copyright:'问道书院 · Agentic RL © 2026'},
    prism:{theme:themes.github,darkTheme:themes.nightOwl,additionalLanguages:['bash','python','yaml','powershell','diff']},
    docs:{sidebar:{autoCollapseCategories:false}},
    tableOfContents:{minHeadingLevel:2,maxHeadingLevel:3}
  }
};
