const {themes}=require('prism-react-renderer');
const repo='https://github.com/njuyaolinxia-design/AgenticRL';
module.exports = {
  title:'Agentic RL 实验笔记',
  tagline:'从一道题开始，学会看懂智能体训练和故障恢复。',
  url:'https://njuyaolinxia-design.github.io',
  baseUrl:'/AgenticRL/',
  trailingSlash:true,
  organizationName:'njuyaolinxia-design',projectName:'AgenticRL',
  favicon:'img/mark.svg',
  onBrokenLinks:'throw',onBrokenAnchors:'throw',
  markdown:{hooks:{onBrokenMarkdownLinks:'throw',onBrokenMarkdownImages:'throw'}},
  i18n:{defaultLocale:'zh-Hans',locales:['zh-Hans']},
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
    colorMode:{defaultMode:'light',respectPrefersColorScheme:true},
    navbar:{
      title:'Agentic RL 实验笔记',logo:{alt:'',src:'img/mark.svg'},
      items:[
        {label:'从零开始',to:'/docs/start/intro/',position:'right'},
        {label:'框架入门',type:'dropdown',position:'right',items:[
          {label:'01   verl 训练入门',to:'/docs/frameworks/verl/intro/'},
          {label:'02   Uni-Agent 任务与评分',to:'/docs/frameworks/uni-agent/intro/'},
          {label:'全部 11 个项目的学习路线',href:repo+'/blob/main/LEARNING_PATHS.md'}]},
        {label:'可靠性实验',to:'/docs/labs/verl-reissue/',position:'right'},
        {label:'技术博客',to:'/blog/',position:'right'},
        {label:'GitHub',href:repo,position:'right',className:'gh-item'}
      ]
    },
    footer:{links:[{label:'更新记录',to:'/docs/changes/history/'},{label:'文章订阅',href:'https://njuyaolinxia-design.github.io/AgenticRL/blog/rss.xml',target:'_blank'},{label:'提交反馈',href:repo+'/issues'},{label:'GitHub',href:repo}],
      copyright:'Agentic RL 实验笔记 · njuyaolinxia-design'},
    prism:{theme:themes.github,darkTheme:themes.nightOwl,additionalLanguages:['bash','python','yaml','powershell']},
    docs:{sidebar:{autoCollapseCategories:false}},
    tableOfContents:{minHeadingLevel:2,maxHeadingLevel:3}
  }
};
