const {themes}=require('prism-react-renderer');
const {siteName,worldName,repository:repo,url,baseUrl,organizationName,projectName,website}=require('./brand.cjs');
module.exports = {
  title:siteName,
  tagline:'从零学强化学习，通过互动实验和八境挑战，搭建、排查与优化 RL 训练系统。',
  url,baseUrl,organizationName,projectName,
  trailingSlash:true,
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
      blogTitle:'问道手记 · 技术博客',blogDescription:'用代码、日志和可复现实验读懂 RL Infra。',showReadingTime:false,
      blogSidebarTitle:'最新文章',feedOptions:{title:siteName+' · 问道手记',description:'智能体训练与可靠性研究',type:['rss','atom'],copyright:siteName+' · 问道手记'},
      onInlineTags:'ignore',onUntruncatedBlogPosts:'throw'
    },
    theme:{customCss:'./src/css/custom.css'},
    sitemap:{changefreq:'weekly'}
  }]],
  themeConfig:{
    colorMode:{defaultMode:'light',respectPrefersColorScheme:false},
    navbar:{title:siteName,logo:{alt:'',src:'img/mark.svg'},items:[]},
    footer:{links:[{label:'第一卷 · RL Infra',to:'/volume/'},{label:'智能师父',to:'/tutor/'},{label:'师徒同行 · 八境来信',to:'/story/'},{label:'修炼者成长',to:'/growth/'},{label:'修炼手记',to:'/progress/'},{label:worldName+' · 八境地图',to:'/world/'},{label:'宗门任务',to:'/missions/'},{label:'verl 综合实战',to:'/projects/verl/'},{label:'工程师路线',to:'/engineer/'},{label:'独立挑战',to:'/challenge/'},{label:'新手指南',to:'/?guide=1'},{label:'零基础预备课',to:'/foundations/'},{label:'工程进阶',to:'/infra/'},{label:'可靠性实验',to:'/docs/labs/verl-reissue/'},{label:'视频与教材',to:'/library/'},{label:'术语词典',to:'/glossary/'},{label:'更新记录',to:'/docs/changes/history/'},{label:'文章订阅',href:website+'blog/rss.xml',target:'_blank'},{label:'提交反馈',href:repo+'/issues'},{label:'GitHub',href:repo}],
      copyright:siteName+' · RL Infra 互动课程 © 2026'},
    prism:{theme:themes.github,darkTheme:themes.nightOwl,additionalLanguages:['bash','python','yaml','powershell','diff']},
    docs:{sidebar:{autoCollapseCategories:false}},
    tableOfContents:{minHeadingLevel:2,maxHeadingLevel:3}
  }
};
