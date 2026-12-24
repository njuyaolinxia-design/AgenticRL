# 砚舟师父的可选本机模型

只有主动开启并提问才会创建工作线程。首次使用约下载 550 MB，运行时还要给浏览器留出数 GB 内存，建议在电脑和稳定网络下使用。

- 原模型 [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct) 由 Qwen 团队发布，采用 [Apache-2.0 许可](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/blob/main/LICENSE)。
- 权重与词表来自 [onnx-community 的固定 ONNX 版本](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/tree/22942cb7d7ba4cc81bb4673549ca4d4614469b5e)。使用 model_quantized.onnx，INT8，512,096,557 字节。
- [Transformers.js 3.8.1](https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/) 采用 [Apache-2.0 许可](https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/LICENSE)。浏览器通过 jsDelivr 加载库及其 [ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/main/js/web) 组件，后者采用 [MIT 许可](https://github.com/microsoft/onnxruntime/blob/main/LICENSE)。仓库未打包上述依赖或权重。

首次取用文件需要访问 Hugging Face、其文件分发站点和 jsDelivr。它们可以看到正常文件请求的网络信息。模型初始化后，网页才把问题、最近最多四条对话和课程摘要传给本机工作线程。推理无需外部问答接口。

浏览器允许时，模型文件会在本站缓存中按块保存。中途停止后完整分块可复用，清除本站数据会移除该缓存和本机学习记录。只想清理模型时，可在浏览器开发者工具的「应用 → 缓存存储」删除 arl-qwen25-int8-v1。若缓存不可用，下一次启动会重新下载。运行组件仍可能需要联网。

小模型可能会出错。成绩、课程完成情况与实验结果请以实际记录为准。若模型无法加载，可继续使用站内的课程问答。
